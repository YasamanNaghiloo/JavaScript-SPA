# A3 SPA

A single-page application (SPA) built with Vanilla JavaScript that simulates a functional desktop environment directly in the web browser. Users can open multiple windowed applications simultaneously, drag them around the workspace, resize them, and interact with them using both the mouse and full keyboard navigation.

![Personal Web Desktop Screenshot](./screenshot.png)

## Included Applications

1. **Memory Game:** A fully keyboard-accessible memory card game. Users can open and play multiple instances of the game simultaneously.
2. **Chat Client:** A real-time chat application utilizing the WebSockets API. It connects to a central server, persists the user's chosen username via `localStorage`, and displays the live message history.
3. **Calculator (Custom App):** A functional desktop calculator that safely evaluates complex mathematical expressions.

## How to Install and Run

**1. Clone and Install Dependencies**

Clone the repo
```bash
   git clone [URL]
```

Navigate to the correct directory
```bash
   cd a3-spa
```
Run:

```bash
npm install
```

**2. Run in Development Mode**
To start the local Vite development server, run:

```
npm run dev
```
(Open the provided ```localhost``` link in your browser).

**3. Build for Production**
To generate the minimized, production-ready distribution code into the ```dist/``` folder, run:
```bash
npm run build
```

**4. Preview the Production Build**
To verify the production build works exactly as expected, run:

```bash
npm run preview
```

## The Chat Application
This is a short description of the chat application that uses the WebSockets API.

### The Server
The server address is:

```wss://courselab.lnu.se/message-app/socket```

You connect to the server via web sockets and send messages using the JSON format:

```bash
{
  "type": "message",
  "data" : "The message text is sent using the data property",
  "username": "MyFancyUsername",
  "channel": "my, not so secret, channel",
  "key": "A api-key. Found when logged in on the course webpage"
}
```

The properties ```type```, ```data```, ```username``` and ```key``` are mandatory when sending a message to the server. The properties ```type```, ```data``` and ```username``` will always be present when you receive a message from the server. Additionally, all properties sent from one user will be echoed to all receiving clients.

### Heartbeat
The web socket server will send a "heartbeat" message to keep the connection open. This message is sent every 40 seconds and has the following structure:

```bash
{
  "type": "heartbeat",
  "data" : "",
  "username": "Server"
}
```

