# DrawingCanvas
Real-Time Collaborative Drawing Canvas

This project is a real-time collaborative drawing canvas where multiple users can draw simultaneously on the same board. It was built to understand how real-time systems work, especially how drawing actions from multiple users can stay synchronized without conflicts.

The focus of this project is canvas fundamentals, WebSocket communication, and global undo/redo logic, rather than UI polish.

Features

Freehand drawing using HTML5 Canvas

Brush and eraser tools with adjustable stroke width

Real-time synchronization using WebSockets (Socket.io)

Cursor position indicators for active users

Global undo/redo that affects all connected users

Multi-user support with color assignment

Tech Stack

Frontend: HTML, CSS, Vanilla JavaScript (Canvas API)

Backend: Node.js, Express

Real-time Communication: Socket.io (WebSockets)

State Management: Server-side operation history

No external drawing libraries are used.

How to Run

Install dependencies:

npm install


Start the server:

npm start


Open your browser and go to:

http://localhost:3000

Testing with Multiple Users

Open the app in multiple browser windows or incognito tabs

Draw in one window and see updates appear in others in real time

Try undo/redo from any window — changes apply globally

How Undo / Redo Works

All drawing actions are stored as operations on the server.
Undo removes the most recent completed stroke from the global history and forces all clients to redraw the canvas from the remaining operations.

This keeps every user’s canvas consistent.

Known Limitations

Canvas state is stored in memory and resets if the server restarts

Undo/redo works at the stroke level (not per point)

Optimized for small to medium groups (not large-scale production use)

Purpose

This project was built as a systems-focused assignment to demonstrate:

Real-time event handling

Canvas rendering logic

Server-authoritative state management

Handling concurrency in collaborative applications
