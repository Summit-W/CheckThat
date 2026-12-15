using System.IO.Compression;
using System.Net;
using CheckThat.Core;
using Xunit;

namespace CheckThat.Core.Tests;

public sealed class UpdaterTest : IDisposable
{
    readonly string dir = Directory.CreateTempSubdirectory("checkthat-versions").FullName;

    public void Dispose()
    {
        try { Directory.Delete(dir, true); } catch (IOException) { }
    }

    sealed class FakeServer(Func<string, HttpResponseMessage> answer) : HttpMessageHandler
    {
        public List<string> Asked { get; } = [];

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancel)
        {
            Asked.Add(request.RequestUri!.AbsolutePath);
            return Task.FromResult(answer(request.RequestUri.AbsolutePath));
        }
    }

    static byte[] Zip(params (string Name, string Text)[] files)
    {
        using var memory = new MemoryStream();
        using (var zip = new ZipArchive(memory, ZipArchiveMode.Create, leaveOpen: true))
            foreach (var (name, text) in files)
            {
                using var writer = new StreamWriter(zip.CreateEntry(name).Open());
                writer.Write(text);
            }
        return memory.ToArray();
    }

    static HttpResponseMessage Ok(string text) => new(HttpStatusCode.OK) { Content = new StringContent(text) };
    static HttpResponseMessage Ok(byte[] data) => new(HttpStatusCode.OK) { Content = new ByteArrayContent(data) };

    [Fact]
    public async Task AsksTheServerForItsVersion()
    {
        var updater = new Updater(new HttpClient(new FakeServer(_ => Ok("0.9.0\n"))), "http://server:16384/", dir);
        Assert.Equal("0.9.0", await updater.LatestAsync());
        Assert.True(Updater.Wants("0.8.0", "0.9.0"));
        Assert.False(Updater.Wants("0.9.0", "0.9.0"));
        Assert.False(Updater.Wants("0.9.0", null));

        var odd = new Updater(new HttpClient(new FakeServer(_ => Ok("../../evil"))), "http://server:16384", dir);
        Assert.Null(await odd.LatestAsync());
        var missing = new Updater(new HttpClient(new FakeServer(_ => new HttpResponseMessage(HttpStatusCode.NotFound))), "http://server:16384", dir);
        Assert.Null(await missing.LatestAsync());
    }

    [Fact]
    public async Task UnpacksTheNewVersionBesideTheOld()
    {
        Directory.CreateDirectory(Path.Combine(dir, "0.8.0"));
        var server = new FakeServer(path => path == "/windows/checkthat-windows.zip"
            ? Ok(Zip(("VERSION", "0.9.0\n"), ("CheckThat.exe", "program"), ("lib/CheckThat.Core.dll", "library")))
            : new HttpResponseMessage(HttpStatusCode.NotFound));
        var updater = new Updater(new HttpClient(server), "http://server:16384", dir);
        var folder = await updater.StageAsync("0.9.0", "0.8.0");
        Assert.Equal(Path.Combine(dir, "0.9.0"), folder);
        Assert.True(File.Exists(Path.Combine(folder!, "CheckThat.exe")));
        Assert.True(File.Exists(Path.Combine(folder!, "lib", "CheckThat.Core.dll")));
        Assert.True(Directory.Exists(Path.Combine(dir, "0.8.0")));
        Assert.False(File.Exists(Path.Combine(dir, "download.zip")));

        Directory.CreateDirectory(Path.Combine(dir, "0.7.0"));
        Updater.Prune(dir, "0.9.0", "0.8.0");
        Assert.Equal(["0.8.0", "0.9.0"], Directory.GetDirectories(dir).Select(Path.GetFileName).Order());
    }

    [Fact]
    public async Task BrokenDownloadChangesNothing()
    {
        foreach (var answer in new[]
                 {
                     Ok(Zip(("VERSION", "0.9.0"))),                           // no program
                     Ok(Zip(("CheckThat.exe", "program"))),                  // no version
                     Ok(Zip(("VERSION", ".."), ("CheckThat.exe", "x"))),     // a version that isn't a folder name
                     Ok("not a zip"),
                     new HttpResponseMessage(HttpStatusCode.NotFound)
                 })
        {
            var updater = new Updater(new HttpClient(new FakeServer(_ => answer)), "http://server:16384", dir);
            Assert.Null(await updater.StageAsync("0.9.0", "0.8.0"));
        }
        Assert.Empty(Directory.GetFileSystemEntries(dir));
    }

    [Fact]
    public async Task UnreachableServer()
    {
        var updater = new Updater(new HttpClient(), "http://127.0.0.1:1", dir);
        Assert.Null(await updater.LatestAsync());
        Assert.Null(await updater.StageAsync("0.9.0", "0.8.0"));
    }

    [Fact]
    public async Task OnlyTheAnnouncedVersionNeverTheRunningOne()
    {
        Directory.CreateDirectory(Path.Combine(dir, "0.8.0"));
        File.WriteAllText(Path.Combine(dir, "0.8.0", "CheckThat.exe"), "running");
        var server = new FakeServer(_ => Ok(Zip(("VERSION", "0.8.0"), ("CheckThat.exe", "program"))));
        var updater = new Updater(new HttpClient(server), "http://server:16384", dir);
        Assert.Null(await updater.StageAsync("0.9.0", "0.8.0"));  // announced 0.9.0, sent the running 0.8.0
        Assert.Null(await updater.StageAsync("0.8.0", "0.8.0"));
        Assert.Equal("running", File.ReadAllText(Path.Combine(dir, "0.8.0", "CheckThat.exe")));
    }
}
