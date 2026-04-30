# Firestore Security Test Payloads

## Pillar 1: Relational Sync (Subjects -> Grades)
```json
{
  "path": "/subjects/math-101",
  "data": {
    "gradeId": "non-existent-grade",
    "name": "Math"
  }
}
```
**Expected**: Denial (relational check failed).

## Pillar 2: Validation Blueprints (News)
```json
{
  "path": "/news/fake-news",
  "data": {
    "title": "A",
    "content": "Too short?",
    "type": "invalid-type",
    "date": "2023-01-01"
  }
}
```
**Expected**: Denial (Validation helper failed).

## Pillar 3: ID Poisoning
```json
{
  "path": "/news/very-long-id-that-exceeds-128-characters-..." ,
  "data": { ... }
}
```
**Expected**: Denial (isValidId failed).

## Pillar 4: Identity integrity (Users)
```json
{
  "path": "/users/victim-uid",
  "op": "write",
  "auth": { "uid": "attacker-uid", "token": { "email": "attacker@gmail.com" } }
}
```
**Expected**: Denial (Unauthorized read/write).

## Pillar 5: Array Guarding (Subject files)
```json
{
  "path": "/subjects/math",
  "data": {
    "files": ["not-an-object"]
  }
}
```
**Expected**: Denial (Schema mismatch).

## Pillar 8: Secure List Queries
```json
{
  "query": "collection('contact_messages')",
  "auth": { "uid": "normal-user" }
}
```
**Expected**: Denial (No list permission for non-admins).
