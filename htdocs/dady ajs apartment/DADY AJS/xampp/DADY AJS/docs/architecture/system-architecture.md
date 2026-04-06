# System Architecture - DADY AJS

## 1. Architecture Style

DADY AJS follows a layered MVC-style monolithic web architecture:

1. Presentation Layer: EJS views + Bootstrap UI.
2. Application Layer: Express routes and middleware.
3. Domain/Data Layer: Model classes and MySQL queries.
4. Infrastructure Layer: PM2 process manager, Node runtime, filesystem uploads.

## 2. Key Components

Client:

1. Browser users (Landlord, Caretaker, Tenant, Agent).
2. HTML/CSS/JS pages rendered by EJS templates.

Application Server:

1. app.js for bootstrapping middleware/routes.
2. Auth middleware for session and role checks.
3. Route modules for domain features:
   - auth, dashboard, apartments, tenants, payments
   - policies, complaints, emergencies, messages, agent
    - vacancies, visitors, refunds, reminders, public apartment description

Data and Persistence:

1. MySQL database for transactional data.
2. Node model classes for data access abstraction.
3. Uploaded files in uploads (emergencies, vacancies).

Operations:

1. PM2 process management for uptime.
2. Health endpoint for service and DB checks.

## 3. Data Flow Summary

1. User request enters Express app.
2. Session/auth middleware validates identity and permissions.
3. Route handler executes business rules.
4. Model performs SQL operations.
5. Response returns rendered page or JSON result.
6. For media features, files are stored in uploads and referenced by DB path.

## 4. Security Controls

1. Session-based authentication.
2. Role-based route access checks.
3. Input validation on payment/vacancy workflows.
4. Helmet, rate limiting, and secure cookies.

## 5. Deployment Topology

1. Single Node.js service on localhost:3000.
2. PM2 keeps service online and auto-restores saved process list.
3. MySQL hosted locally or on configured DB host.

## 6. System Architecture Diagram (Mermaid)

```mermaid
flowchart LR
    U1[Landlord/Caretaker Browser]
    U2[Tenant Browser]
    U3[Agent Browser]

    subgraph APP[Node.js Express Application]
        A1[app.js Bootstrap]
        A2[Auth and Role Middleware]
        A3[Route Layer]
        A4[Model Layer]
        A5[EJS Views]
        A6[Upload Storage Module]
    end

    subgraph DB[MySQL Database]
        D1[users]
        D2[tenants]
        D3[apartments]
        D4[payments]
        D5[vacancy_logs and vacancy_log_images]
        D6[utility_bills]
        D7[notifications and messages]
        D8[visitor_registrations]
        D9[refund_requests]
        D10[rent_reminders]
    end

    OPS[PM2 Process Manager]

    U1 --> A1
    U2 --> A1
    U3 --> A1

    A1 --> A2 --> A3
    A3 --> A4
    A3 --> A5
    A3 --> A6

    A4 --> D1
    A4 --> D2
    A4 --> D3
    A4 --> D4
    A4 --> D5
    A4 --> D6
    A4 --> D7
    A4 --> D8
    A4 --> D9
    A4 --> D10

    OPS --> A1
```

## 7. Updated Main Process Flow

```mermaid
flowchart TD
    A[Agent Finds Tenant] --> B[Tenant Register Account]
    B --> C[View Apartment Description]
    C --> D[Accept Terms and Conditions]
    D --> E[System Verify Registration]
    E --> F[Check Room Availability]
    F --> G[Assign Room]
    G --> H[Pay Rent]
    H --> I[Payment Confirmation]
    I --> J[Car Park Request Optional]
    J --> K[Visitor Registration]
    K --> L[Utility Bills]
    L --> M[Emergency or Complaint]
    M --> N[Announcements]
    N --> O[Reminder System]
    O --> P[Renewal Alert]
    P --> Q[Refund Request If Leaving]
```

## 8. Recommended Next Architecture Improvements

1. Add service layer between routes and models for clearer business boundaries.
2. Introduce typed validation schemas for request payloads.
3. Add audit logging for payment approvals/rejections.
4. Add automated backup and restore checks for DB and uploads.
