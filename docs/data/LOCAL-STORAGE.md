# Local Storage & Persistence Policy — Macra Food

All persistent state is managed via `@react-native-async-storage/async-storage`:

| Storage Key | Data Type | Purpose | Expiration Policy |
| :--- | :--- | :--- | :--- |
| `@macra_auth_token` | `string` | JWT bearer session token | Removed on logout or 401 |
| `@macra_user_profile`| `JSON string` | Cached user profile | Updated on profile edit |
| `@macra_selected_address`| `JSON string` | Currently active delivery address | Retained across sessions |
| `@macra_assigned_kitchen`| `JSON string` | Assigned cloud kitchen details | Invalidated if address changes |
| `@macra_cart` | `JSON string` | Uncommitted cart line items | Retained or cleared on order |
| `@macra_has_onboarded` | `boolean` | First-launch onboarding guard | Never expires |
