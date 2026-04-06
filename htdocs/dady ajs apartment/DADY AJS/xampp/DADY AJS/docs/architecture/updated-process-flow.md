# Updated System Process and Functional Requirements

## Updated Main Process Flow

```mermaid
flowchart TD
    AG[Agent Finds Tenant] --> TR[Tenant Register Account]
    TR --> AD[View Apartment Description]
    AD --> TC[View and Accept Terms and Conditions]
    TC --> VR[System Verify Registration]
    VR --> RA[Check Room Availability]
    RA --> AR[Assign Room]
    AR --> PR[Pay Rent]
    PR --> PC[Payment Confirmation]
    PC --> CP[Car Park Request Optional]
    CP --> VM[Visitor Registration]
    VM --> UB[Utility Bills]
    UB --> EC[Emergency or Complaint]
    EC --> AN[Announcements]
    AN --> RS[Reminder System]
    RS --> RN[Renewal Alert]
    RN --> RF[Refund Request If Leaving]
```

## Reminder Levels and Status

1. 2 Month Reminder - Status: Sent
2. 1 Month Reminder - Status: Active
3. Renewal Alert - Status: Pending

## New Functional Requirements for SRS

1. The system shall allow tenants to view apartment description.
2. The system shall allow tenants to accept terms and conditions.
3. The system shall manage parking space requests.
4. The system shall allow tenants to register visitors.
5. The system shall allow tenants to request refunds.
6. The system shall generate rent reminders.
7. The system shall generate renewal alerts.
8. The system shall track reminder status.
