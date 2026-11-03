# Address Service Specification — Macra Food

## Module: `src/services/api/addressService.js`

| Method | Endpoint | HTTP | Description |
| :--- | :--- | :--- | :--- |
| `getAddresses()` | `/addresses` | `GET` | Lists customer saved delivery addresses |
| `createAddress(payload)` | `/addresses` | `POST` | Adds new address with coordinates and landmark |
| `updateAddress(id, payload)` | `/addresses/:id` | `PUT` | Updates existing address details |
| `deleteAddress(id)` | `/addresses/:id` | `DELETE`| Removes address from customer account |
