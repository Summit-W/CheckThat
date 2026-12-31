using System.Net;
using System.Text;
using CheckThat.Core;
using Xunit;

namespace CheckThat.Core.Tests;

/// <summary>The store's sync runs, against a made-up server that answers at once.</summary>
public sealed class StoreRefreshTest : IDisposable
{
    readonly string dir = Directory.CreateTempSubdirectory("checkthat-refresh").FullName;

    public void Dispose() => Directory.Delete(dir, true);

    // Answers on the spot (a completed task), as a fast local server can
    sealed class InstantServer : HttpMessageHandler
    {
        public int Pulls { get; private set; }

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancel)
        {
            if (request.Method == HttpMethod.Get)
                Pulls++;
            var json = request.Method == HttpMethod.Get
                ? """{"rev": 0, "data_id": "aaaa", "items": [], "countdowns": [], "calendars": []}"""
                : """{"rev": 0, "applied": [], "stale": []}""";
            return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(json, Encoding.UTF8, "application/json"),
            });
        }
    }

    [Fact]
    public async Task ARunThatFinishedAtOnceDoesNotBlockTheNextOnes()
    {
        var server = new InstantServer();
        var store = new Store(Rules.ForThisComputer(), Path.Combine(dir, "data.json"), server);
        store.Configure("http://checkthat.test", "token", "cs");
        var before = server.Pulls;
        await store.RefreshAsync();
        await store.RefreshAsync();
        await store.RefreshAsync();
        Assert.Equal(before + 3, server.Pulls);
        Assert.Equal(before + 3, store.Finished);
        Assert.False(store.Busy);
    }
}
