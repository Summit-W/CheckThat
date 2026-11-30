The image build puts the desktop widget here (`install.sh` and
`checkthat-desktop.tar.gz`, see `server/Dockerfile`), and the server embeds it.
In a plain `go build` this folder holds only this note, and the `/desktop/`
endpoints answer 404.
