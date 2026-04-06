# Use Case Diagram - DADY AJS

## Actors

1. Landlord
2. Caretaker
3. Tenant
4. Agent

## Core Use Cases

Landlord/Caretaker:

1. Manage apartments
2. Manage tenants and assignments
3. Review/approve/reject payments
4. Post vacancy logs and photos
5. Toggle vacancy status and edit vacancy media
6. Review emergencies and complaints
7. Read tenant messages and send announcements

Tenant:

1. Login and view dashboard
2. View apartment description
3. Accept terms and conditions
2. Submit payment with method/reference
3. Submit utility payment with billing month
4. Report emergencies and complaints
5. Request parking space
6. Register visitors
7. Request refunds
8. View reminder status and renewal alerts
9. View available vacancies
10. Send message to admin

Agent:

1. View vacancy notifications
2. Browse available vacancies
3. Schedule visits
4. Manage prospects

## UML-Style Use Case Diagram (Mermaid)

```mermaid
usecaseDiagram
    actor User
    actor "Landlord" as Landlord
    actor "Caretaker" as Caretaker
    actor "Tenant" as Tenant
    actor "Agent" as Agent

    User <|-- Landlord
    User <|-- Caretaker
    User <|-- Tenant
    User <|-- Agent

    rectangle "DADY AJS" {
        (Authenticate User) as UC_AUTH
        (View Dashboard) as UC_DASH

        (Manage Apartments) as UC_APT
        (Manage Tenants and Assignments) as UC_TENANT_MGMT
        (Approve or Reject Payments) as UC_APPROVE_PAY
        (Post Vacancy Logs and Photos) as UC_POST_VAC
        (Edit or Close Vacancy Logs) as UC_EDIT_VAC
        (View Emergencies and Complaints) as UC_ADMIN_ISSUES
        (Read Tenant Messages) as UC_MSG_INBOX

        (Submit Payment) as UC_SUBMIT_PAY
        (Submit Utility Payment by Month) as UC_SUBMIT_UTILITY
        (Request Parking Space) as UC_PARKING
        (Register Visitor) as UC_VISITOR
        (Request Refund) as UC_REFUND
        (View Reminder Status) as UC_REMINDER
        (View Apartment Description) as UC_APT_DESC
        (Accept Terms and Conditions) as UC_TERMS
        (Report Emergency) as UC_REPORT_EMERGENCY
        (Submit Complaint) as UC_SUBMIT_COMPLAINT
        (Browse Available Vacancies) as UC_BROWSE_VAC
        (Send Message to Admin) as UC_MSG_ADMIN

        (View Vacancy Notifications) as UC_VIEW_NOTIF
        (Schedule Visit) as UC_SCHEDULE_VISIT
        (Manage Prospects) as UC_PROSPECT

        (Validate Role Access) as UC_ROLE
        (Validate Payment Details) as UC_VALIDATE_PAY
    }

    Landlord --> UC_DASH
    Caretaker --> UC_DASH
    Tenant --> UC_DASH
    Agent --> UC_DASH

    Landlord --> UC_APT
    Caretaker --> UC_APT
    Landlord --> UC_TENANT_MGMT
    Caretaker --> UC_TENANT_MGMT
    Landlord --> UC_APPROVE_PAY
    Caretaker --> UC_APPROVE_PAY
    Landlord --> UC_POST_VAC
    Caretaker --> UC_POST_VAC
    Landlord --> UC_EDIT_VAC
    Caretaker --> UC_EDIT_VAC
    Landlord --> UC_ADMIN_ISSUES
    Caretaker --> UC_ADMIN_ISSUES
    Landlord --> UC_MSG_INBOX
    Caretaker --> UC_MSG_INBOX

    Tenant --> UC_SUBMIT_PAY
    Tenant --> UC_SUBMIT_UTILITY
    Tenant --> UC_PARKING
    Tenant --> UC_VISITOR
    Tenant --> UC_REFUND
    Tenant --> UC_REMINDER
    Tenant --> UC_APT_DESC
    Tenant --> UC_TERMS
    Tenant --> UC_REPORT_EMERGENCY
    Tenant --> UC_SUBMIT_COMPLAINT
    Tenant --> UC_BROWSE_VAC
    Tenant --> UC_MSG_ADMIN

    Agent --> UC_BROWSE_VAC
    Agent --> UC_VIEW_NOTIF
    Agent --> UC_SCHEDULE_VISIT
    Agent --> UC_PROSPECT

    UC_DASH ..> UC_AUTH : <<include>>
    UC_APT ..> UC_ROLE : <<include>>
    UC_TENANT_MGMT ..> UC_ROLE : <<include>>
    UC_APPROVE_PAY ..> UC_ROLE : <<include>>
    UC_POST_VAC ..> UC_ROLE : <<include>>
    UC_EDIT_VAC ..> UC_ROLE : <<include>>
    UC_ADMIN_ISSUES ..> UC_ROLE : <<include>>
    UC_MSG_INBOX ..> UC_ROLE : <<include>>

    UC_SUBMIT_PAY ..> UC_VALIDATE_PAY : <<include>>
    UC_SUBMIT_UTILITY ..> UC_SUBMIT_PAY : <<extend>>
```
