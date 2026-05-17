# Security Specification - Sana's Ethnic Store

## Data Invariants
1.  **User Profile**: A user profile (`/users/{uid}`) must have a `uid` matching the document ID and `request.auth.uid`. Role cannot be changed after creation without admin intervention (simulated).
2.  **Store Ownership**: A store (`/stores/{storeId}`) must have an `ownerId` matching `request.auth.uid`. A user can only own ONE store (enforced via storeId in user profile).
3.  **Product Integrity**: A product (`/products/{productId}`) must belong to a valid `storeId` owned by the requester.
4.  **Order Privacy**: Orders are private to the customer who placed them AND the store owner.
5.  **Status Flow**: Order status can only be updated by the store owner and must follow a logical flow (e.g., pending -> accepted -> shipped).

## The Dirty Dozen Payloads (Targeting Failures)
1.  **Identity Theft**: Create a user profile with a UID different from the auth UID. (EXPECTED: DENIED)
2.  **Role Escalation**: Existing customer tries to update their role to 'owner'. (EXPECTED: DENIED)
3.  **Store Hijacking**: User tries to update another owner's store name. (EXPECTED: DENIED)
4.  **Product Injection**: Owner tries to add a product to a store ID they don't own. (EXPECTED: DENIED)
5.  **Price Manipulation**: Owner updates a product but sets price to a string. (EXPECTED: DENIED)
6.  **Order Snooping**: Customer tries to list orders belonging to another customer. (EXPECTED: DENIED)
7.  **Status Forgery**: Customer tries to mark their own order as 'shipped'. (EXPECTED: DENIED)
8.  **Orphaned Order**: Create an order without a valid customerId. (EXPECTED: DENIED)
9.  **Store Proliferation**: Owner tries to create a second store (when storeId is already set in their user doc). (EXPECTED: DENIED)
10. **Junk ID**: Attempt to create a document with a 2KB string as ID. (EXPECTED: DENIED)
11. **Shadow Write**: Update a product adding an `isFeatured` secret field not in the schema. (EXPECTED: DENIED)
12. **PII Leak**: Unauthenticated user tries to read a customer's address from an order. (EXPECTED: DENIED)

## Red Team Audit Prep
I will create a comprehensive `firestore.rules` that addresses these scenarios using the Master Gate and Action-Based update patterns.
