// Windows launcher. Run from any writable directory, even when another copy is running.
using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Threading;
using System.Windows.Forms;
using System.Reflection;
[assembly: AssemblyTitle("Puppet Studio")]
[assembly: AssemblyVersion("4.3.1.0")]
static class Launcher {
    static readonly string root = AppDomain.CurrentDomain.BaseDirectory;
    static readonly string server = Path.Combine(root, @"studio\target\release\puppet_studio_v2.exe");
    static string Url(int port) { return "http://127.0.0.1:" + port + "/"; }
    static bool Ready(int port) {
        try {
            var request = WebRequest.CreateHttp(Url(port)+"api/catalog");
            request.Proxy = null;
            request.Timeout = 1500;
            using(var response = request.GetResponse()) return response.ContentType.StartsWith("application/json");
        } catch(WebException) { return false; }
    }
    static string Start() {
        if(!File.Exists(server) || !File.Exists(Path.Combine(root, @"puppets\catalog.json")))
            throw new IOException("Extract the whole PuppetStudio folder before launching.");
        string scratch = Directory.CreateDirectory(Path.Combine(root, @"runtime\temp")).FullName;
        string flag = Path.Combine(scratch, "server.txt");
        if(File.Exists(flag)) {
            var saved = File.ReadAllLines(flag);
            int pid, port;
            if(saved.Length==2 && int.TryParse(saved[0],out pid) && int.TryParse(saved[1],out port) && port>=8796 && port<8897) {
                try {
                    using(var p = Process.GetProcessById(pid))
                        if(String.Equals(p.MainModule.FileName,server,StringComparison.OrdinalIgnoreCase) && Ready(port))return Url(port);
                } catch(ArgumentException) {} catch(InvalidOperationException) {} catch(System.ComponentModel.Win32Exception) {}
            }
        }
        for(int port=8796; port<8897; ++port) {
            var probe = new TcpListener(IPAddress.Loopback,port);
            try { probe.Start(); } catch(SocketException) { continue; } finally { probe.Stop(); }
            var info = new ProcessStartInfo(server,"serve --port "+port) {
                UseShellExecute=false, CreateNoWindow=true, WorkingDirectory=root
            };
            using(var proc = Process.Start(info)) {
                for(int i=0; i<50; ++i) {
                    if(proc.WaitForExit(120)) break;
                    if(Ready(port) && !proc.HasExited) {
                        File.WriteAllLines(flag,new[]{proc.Id.ToString(),port.ToString()});
                        return Url(port);
                    }
                }
                if(!proc.HasExited)throw new IOException("The local server took too long to start. Try again.");
            }
        }
        throw new IOException("No free Studio port. Close other Studio copies and retry.");
    }
    [STAThread] static int Main(string[] args) {
        try {
            string url=Start();
            if(args.Length==0 || args[0]!="--no-browser")Process.Start(new ProcessStartInfo(url){UseShellExecute=true});
            return 0;
        } catch(Exception e) {
            if(args.Length==0)MessageBox.Show(e.Message,"Puppet Studio",MessageBoxButtons.OK,MessageBoxIcon.Error);
            return 1;
        }
    }
}
