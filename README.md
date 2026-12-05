# Getting Started with the Ticket Kiosk

The ticket kiosk is a React-based app that connects to a local node server API that can interface with an Arduino board and ticket printer to print a ticket.

## Development setup (node-gyp / native modules)

This project uses native dependencies (e.g. `johnny-five` → `@serialport/bindings`). To avoid node-gyp errors:

1. **Node version**  
   Use the Node version in `package.json` → `engines.node` (e.g. 18.x). With nvm:  
   `nvm install 18 && nvm use 18`

2. **macOS – native build tools**  
   Install Xcode Command Line Tools (compilers, etc.):  
   `xcode-select --install`  
   Ensure Python is available (`python3 --version`); the system Python or Homebrew Python is fine.

3. **Version mismatches**  
   If you still see node-gyp errors, align your Node version with what the native package supports (see [node-gyp](https://github.com/nodejs/node-gyp) and the package’s docs).

Testing locally
Start the UI server in development mode with `yarn start`
Start the Ticket printing API with `node server.js`

The email address is set from a local environment variable file called `TICKET_EMAIL`. Change the value in the `.env` file to change it.
If you want to disable the Ticket printing screen set the `TICKET_PRINTER` variable to false

## Validating ticket links and QR codes

With the UI (`yarn start`) and API (`node server.js`) running:

- <http://localhost:3000/ticketdisplay> — the ticket screen with its QR code. Picks a random destination on every load, so refresh to see another.
- <http://localhost:3002/ticket> — a random ticket as JSON, including the `destinationTicketURL` the QR code encodes.
- <http://localhost:3002/ticket/Hogwarts> — the ticket for one destination. Use any `Filename` from `src/data/DAM_URLs.csv` without the `.pdf`.

To check every DAM link in the CSV at once, run `npm run verify:dam-urls` (`src/data/urlVerifier.js`). The `verify-dam-urls` GitHub Action runs the same check.

### Testing the printer fault state

The ticket machine has a physical fault button labelled **Test**. Press it to put the machine into the fault state, where the kiosk fails over to the digital ticket (the on-screen QR code) instead of printing. Press the **Reset** button to take it out of the fault state.

### Ticket printer debug URLs

With `node server.js` running:

- <http://localhost:3002/> — API index page listing the endpoints, with Arduino wiring pictures.
- <http://localhost:3002/printer-status> — current printer state as JSON (`{ "printerOk": true }`). Shows `false` while the printer is in the fault state.
- <http://localhost:3002/printer-status-stream> — live stream (server-sent events) of printer state changes; leave it open while pressing **Test** / **Reset**.
- <http://localhost:3002/printTicket> — closes the print relay so the machine prints a ticket; the relay releases automatically after a hold.
- <http://localhost:3002/open> — releases the print relay immediately.
- <http://localhost:3002/blink> — blinks the Arduino's onboard LED (checks the board is connected).
- <http://localhost:3002/light> — flashes the kiosk light.

## Kiosk install (Electron app, Windows 10 or 11)

The kiosk screen runs as an Electron app, and the PC is locked down so visitors only see that screen. The Arduino API (`node server.js`) stays a separate process, started at boot by a scheduled task.

Full instructions, day-to-day tasks and troubleshooting: **[Kiosk install guide](docs/kiosk-install-guide.md)**. In short:

1. [Check the PC](docs/kiosk-install-guide.md#1-check-the-pc): Windows 10 Pro, Enterprise or Education (1809 or later), or Windows 11.
2. [Build the app](docs/kiosk-install-guide.md#2-build-the-app): `npm run dist:win`.
3. [Copy the app](docs/kiosk-install-guide.md#3-copy-the-app-to-the-pc): `dist/win-unpacked` to `C:\Program Files\Ticket Kiosk`.
4. [Set up the scheduled tasks](docs/kiosk-install-guide.md#4-set-up-the-scheduled-tasks): keep the `node server.js` task, disable the old `serve` and Chrome tasks.
5. [Lock the PC down](docs/kiosk-install-guide.md#5-lock-the-pc-down): run `scripts\setup-kiosk.ps1` as SYSTEM, then restart.
6. [Turn off popups](docs/kiosk-install-guide.md#6-turn-off-popups-in-the-kiosk-account): run `scripts\kiosk-user-settings.ps1` with the kiosk account signed out, then restart.
7. [Check it works](docs/kiosk-install-guide.md#7-check-it-works).

Staff exit: Ctrl+Alt+Del, sign out. To undo the lockdown, see [Remove the lockdown](docs/kiosk-install-guide.md#remove-the-lockdown).

For development, `npm run electron` runs the app in a window against the current `build/` folder (run `npm run build` first), and `node electron/main.js` self-checks its file serving.

## Running in your local docker

`docker build -t interimaginary:kiosk .`
`docker run -p 3000:80 interimaginary:kiosk`

Opening the locally hosted URL on Docker
<http://localhost>

## Deploying to heroku (deploys the static app not the container)

`heroku login`
`git remote add heroku https://git.heroku.com/limitless-forest-56616.git`
`git push heroku main`
`heroku open`

To view the app directly:
<https://limitless-forest-56616.herokuapp.com/>

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Available Scripts

In the project directory, you can run:

### `yarn start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

The page will reload if you make edits.\
You will also see any lint errors in the console.

### `yarn test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `yarn build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `yarn eject`

**Note: this is a one-way operation. Once you `eject`, you can’t go back!**

If you aren’t satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you’re on your own.

You don’t have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn’t feel obligated to use this feature. However we understand that this tool wouldn’t be useful if you couldn’t customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `yarn build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)
