# Future Backend Architecture & Requirements — Macra Food

## 1. Backend Mission
The future Macra Food backend must serve as a high-throughput, cloud-native microservices architecture orchestrating customer requests, cloud kitchen management (Kitchen Display Systems - KDS), inventory sync, and rider dispatch.

## 2. Core Functional Responsibilities
1. **Authentication Service**: Phone OTP verification via Twilio / Kaleyra; JWT issuance and token blacklisting via Redis.
2. **Kitchen & Geofencing Service**: PostGIS geospatial queries calculating real-time polygon coverage and driving distances.
3. **Kitchen Display System (KDS)**: WebSockets delivering live tickets to kitchen tablet screens.
4. **Order State Machine**: Enforces valid status transitions and sends dispatch events to third-party 3PL logistics (Shadowfax, Dunzo, internal fleet).
