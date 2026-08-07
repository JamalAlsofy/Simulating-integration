Just recorded a short demo of the 3D website I built using Three.js and Angular.
One of the most important architectural decisions in this project was implementing a robust Event Bus pattern to handle real-time communication.
Instead of tightly coupling components, I introduced an Event Bus layer that acts as the central nervous system of the application. Here’s how it works:
Channels serve as logical communication pathways. Each part of the 3D experience (scene updates, user interactions, animations, UI state, etc.) publishes or subscribes to specific channels.
These channels are connected to a message broker — in this case, RabbitMQ and Kafka — depending on the use case.
RabbitMQ handles reliable, ordered message delivery for critical events.
Kafka powers high-throughput, event streaming scenarios where we need to process large volumes of real-time updates.
This architecture gives us several key advantages:
Complete decoupling between the frontend (Angular + Three.js) and backend services
Easy scaling — we can add more consumers without touching the 3D client
Real-time synchronization across multiple users or sessions
Better maintainability and testability of the system
The Event Bus turned out to be the backbone that made the entire 3D experience feel responsive and dynamic.
Would love to hear your thoughts — have you used a similar event-driven approach in your frontend or 3D projects?
