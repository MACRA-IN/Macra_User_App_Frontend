# Address Management Module — Macra Food

## 1. Overview
Maintains the customer's delivery book with support for multiple tagged addresses.

## 2. Data Structure
- `id`: Unique address UUID.
- `tag`: `Home`, `Work`, `Other`.
- `houseNo`, `buildingName`, `street`, `landmark`.
- `coordinates`: `{ latitude, longitude }`.
- `isDefault`: Boolean flag designating primary address.
