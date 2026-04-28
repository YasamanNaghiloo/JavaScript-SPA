# A3 SPA

A single-page application (SPA) built with Vanilla JavaScript that simulates a functional desktop environment directly in the web browser. Users can open multiple windowed applications simultaneously, drag them around the workspace, resize them, and interact with them using both the mouse and full keyboard navigation.

![Personal Web Desktop Screenshot](./screenshots/pwd.png)

## Included Applications

1. **Memory Game:** A fully keyboard accessible memory card game.

![Memory App](./screenshots/memory.png)

2. **Chat Client:** A chat application utilizing the WebSockets API. It connects to a central server, persists the user's chosen username via `localStorage`, and displays the live message history.

![Chat App](./screenshots/chat.png)

3. **Calculator:** A functional desktop calculator that safely evaluates complex mathematical expressions.
![Calculator App](./screenshots/calculator.png)
## How to Install and Run
Follow these steps to get the development environment running locally.
### Prerequisites
- [Node.js](https://nodejs.org/) (Latest LTS recommended)
- npm (comes with Node)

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

## Presentation Video

[Watch the Presentation Video](https://drive.google.com/file/d/1l1pQ96rF7rDXU6GXsxE3_4R_muAc5dFh/view?usp=sharing)

Please change the video quality to 720 when you open the link to watch the video

