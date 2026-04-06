# Project Charter - DADY AJS Apartment Management System

## 1. Project Overview

Project Name: DADY AJS Apartment Management System

Purpose:
Build a secure, role-based web platform to manage apartment operations including tenancy, payments, utility billing, emergencies, communication, vacancies, and agent workflows.

## 2. Vision and Objectives

Vision:
Deliver an always-available apartment operations platform that improves management efficiency, tenant experience, and revenue visibility.

Primary Objectives:

1. Centralize apartment and tenant administration in one system.
2. Improve financial control through rent and utility payment workflows.
3. Provide transparent vacancy lifecycle management with photos and agent notification.
4. Reduce operational response time for complaints and emergencies.
5. Enable communication between tenants, management, and agents.

## 3. Scope

In Scope:

1. User authentication and role-based authorization.
2. Apartment, tenant, and assignment management.
3. Payment submission, approval, rejection, and reminders.
4. Utility payment monthly tracking.
5. Vacancy logs with image upload and role-specific views.
6. Emergency reporting and contact management.
7. Tenant-admin messaging and announcements.
8. Agent workflows: prospect handling, visits, notifications.

Out of Scope (Current Phase):

1. Third-party payment gateway settlement automation.
2. Full accounting ledger integration.
3. Native mobile app.
4. Multi-property multi-company tenancy model.

## 4. Stakeholders

Executive Sponsor:
Property Owner / Landlord

Primary Users:

1. Landlord
2. Caretaker
3. Tenant
4. Agent

Technical Stakeholders:

1. Application Developer / Maintainer
2. Database Administrator
3. Infrastructure Operator

## 5. Success Criteria

1. 95%+ successful login and dashboard access during business hours.
2. 100% of utility payments captured with billing month for utility type.
3. Vacancy posts are visible to agents/tenants in under 5 seconds.
4. Average emergency report to admin visibility under 1 minute.
5. Zero critical data loss incidents in normal operation.

## 6. Constraints and Assumptions

Constraints:

1. Runs in a Windows + Node.js + MySQL environment.
2. Deployment managed with PM2.
3. Existing schema and routes must remain backward compatible.

Assumptions:

1. Users have stable local network or localhost access.
2. Database credentials are available and valid.
3. PM2 remains process manager for reliability.

## 7. Risks and Mitigations

1. Process downtime risk
Mitigation: PM2 startup registration, health checks, restart routine.

2. Schema drift risk across environments
Mitigation: Runtime schema safety checks and migration scripts.

3. Feature regression risk
Mitigation: Incremental deployment and targeted route checks.

4. Invalid payment metadata risk
Mitigation: Strict server-side validation per payment type.

## 8. Milestones

1. Core platform stabilization complete.
2. Vacancy log and media workflow complete.
3. Electronic money payment workflow complete.
4. Utility monthly tracking complete.
5. Architecture artifacts completed.

## 9. Governance and Change Control

1. All feature changes must include route and data validation.
2. Production/process changes require PM2 restart and save.
3. New modules should include role and permission review.
4. Key diagrams and architecture docs should be updated after major feature additions.
