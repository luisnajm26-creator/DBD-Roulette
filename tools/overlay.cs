// Muestra la ruleta encima de Dead by Daylight: F8 la abre y F8 la oculta.
// Compilar con tools\overlay.cmd (usa el compilador que ya trae Windows).
//
// Es una capa transparente siempre visible, a propósito: no se inyecta en el juego ni
// lee su memoria, como haría ReShade, porque DBD usa Easy Anti-Cheat. Por eso el juego
// debe estar en "ventana sin bordes"; en pantalla completa exclusiva no se vería.
// El aspecto (paneles translúcidos) está en css/styles.css, clase "ingame".
using System;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

class Overlay : Form
{
    const Keys TOGGLE = Keys.F8;
    const int WM_HOTKEY = 0x0312, MOD_NOREPEAT = 0x4000, WS_EX_TOOLWINDOW = 0x80, WS_EX_NOREDIRECTIONBITMAP = 0x200000;
    const int GWL_EXSTYLE = -20, WS_EX_TRANSPARENT = 0x20, WS_EX_LAYERED = 0x80000, LWA_ALPHA = 2;
    const int FADE_MS = 140;   // igual que la transición de .ingame en css/styles.css

    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] static extern bool RegisterHotKey(IntPtr window, int id, int modifiers, int key);
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr window);

    [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr window, int index);
    [DllImport("user32.dll")] static extern int SetWindowLong(IntPtr window, int index, int value);
    [DllImport("user32.dll")] static extern bool SetLayeredWindowAttributes(IntPtr window, int key, byte alpha, int flags);

    static readonly string root = AppDomain.CurrentDomain.BaseDirectory;
    static readonly string libs = Path.Combine(root, "webview2");

    readonly WebView2 web = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.Transparent };
    IntPtr game = GetForegroundWindow();   // ventana que tenía el foco antes de abrir la ruleta
    bool open;
    bool hud;      // la página tiene perks que mostrar en la esquina con la ruleta oculta (js/hud.js)

    Overlay()
    {
        Text = "DBD Ruleta";
        FormBorderStyle = FormBorderStyle.None;
        ShowInTaskbar = false;
        TopMost = true;
        StartPosition = FormStartPosition.Manual;
        // shortcut: siempre en el monitor principal, cambiar si alguien juega en otro monitor
        Bounds = Screen.PrimaryScreen.Bounds;
        Controls.Add(web);
    }

    // Sin superficie propia ni fondo pintado, lo que la página deja transparente muestra el juego
    protected override CreateParams CreateParams
    {
        get { var p = base.CreateParams; p.ExStyle |= WS_EX_NOREDIRECTIONBITMAP | WS_EX_TOOLWINDOW | WS_EX_LAYERED; return p; }
    }
    protected override void OnPaintBackground(PaintEventArgs e) { }

    // El cuadro de la esquina aparece sin quitarle el foco al juego
    protected override bool ShowWithoutActivation { get { return hud && !open; } }

    // Con la ruleta oculta, los clics atraviesan la capa y llegan al juego
    void SetClickThrough(bool on)
    {
        int style = GetWindowLong(Handle, GWL_EXSTYLE);
        SetWindowLong(Handle, GWL_EXSTYLE, on ? style | WS_EX_TRANSPARENT : style & ~WS_EX_TRANSPARENT);
    }

    protected override async void OnLoad(EventArgs e)
    {
        base.OnLoad(e);
        SetLayeredWindowAttributes(Handle, 0, 255, LWA_ALPHA);
        if (!RegisterHotKey(Handle, 1, MOD_NOREPEAT, (int)TOGGLE))
        {
            Fail("La tecla " + TOGGLE + " ya está en uso. Si la ruleta ya está abierta, pulsa " + TOGGLE + " para verla.");
            return;
        }
        try
        {
            // Perfil propio: conserva el progreso y no se mezcla con el navegador del usuario
            string profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "DBD-Ruleta");
            await web.EnsureCoreWebView2Async(await CoreWebView2Environment.CreateAsync(null, profile));
        }
        catch (Exception error)
        {
            Fail("No se pudo iniciar WebView2, que se usa para mostrar la ruleta.\n\n" + error.Message);
            return;
        }
        var settings = web.CoreWebView2.Settings;
        settings.AreDefaultContextMenusEnabled = false;
        settings.AreBrowserAcceleratorKeysEnabled = false;
        settings.IsZoomControlEnabled = false;
        settings.IsStatusBarEnabled = false;
        web.CoreWebView2.WebMessageReceived += delegate(object s, CoreWebView2WebMessageReceivedEventArgs m)
        {
            string message = m.TryGetWebMessageAsString();
            if (message == "exit") { Close(); return; }
            if (hud == (message == "hud")) return;
            hud = !hud;
            if (!open) Visible = hud;   // la tirada terminó o empezó con la ruleta oculta
        };
        web.CoreWebView2.NavigationCompleted += delegate { if (!open) Open(); };
        web.CoreWebView2.Navigate(new Uri(Path.Combine(root, "index.html")).AbsoluteUri);
    }

    protected override void WndProc(ref Message m)
    {
        if (m.Msg == WM_HOTKEY && web.CoreWebView2 != null)
        {
            if (open) CloseLayer();
            else { game = GetForegroundWindow(); Open(); }
        }
        base.WndProc(ref m);
    }

    void Fade() { web.CoreWebView2.ExecuteScriptAsync("document.documentElement.classList.toggle('open'," + (open ? "true" : "false") + ")"); }

    void Open()
    {
        open = true;
        SetClickThrough(false);
        Show();
        SetForegroundWindow(Handle);
        web.Focus();
        Fade();
    }

    async void CloseLayer()
    {
        open = false;
        SetClickThrough(true);
        Fade();
        // El foco vuelve al juego enseguida; la capa se oculta cuando termina de desvanecerse
        if (GetForegroundWindow() == Handle) SetForegroundWindow(game);
        await Task.Delay(FADE_MS);
        if (!open && !hud) Hide();
    }

    void Fail(string message)
    {
        MessageBox.Show(message, "DBD Ruleta", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        Close();
    }

    [STAThread]
    static void Main()
    {
        SetProcessDPIAware();
        if (!File.Exists(Path.Combine(root, "index.html")) || !File.Exists(Path.Combine(libs, "WebView2Loader.dll")))
        {
            MessageBox.Show("Pon este programa en la carpeta de la ruleta, junto a index.html y la carpeta webview2.", "DBD Ruleta");
            return;
        }
        AppDomain.CurrentDomain.AssemblyResolve += delegate(object s, ResolveEventArgs e)
        {
            string file = Path.Combine(libs, new AssemblyName(e.Name).Name + ".dll");
            // Unsafe: LoadFrom rechaza las bibliotecas que Windows marca como descargadas de internet
            return File.Exists(file) ? Assembly.UnsafeLoadFrom(file) : null;
        };
        Run();
    }

    // Aparte de Main para que WebView2 se cargue cuando AssemblyResolve ya está puesto
    [MethodImpl(MethodImplOptions.NoInlining)]
    static void Run()
    {
        CoreWebView2Environment.SetLoaderDllFolderPath(libs);
        Application.Run(new Overlay());
    }
}
