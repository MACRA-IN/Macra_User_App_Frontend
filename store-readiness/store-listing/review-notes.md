# Review notes for App Review and Play review (MACRA)

**Sign-in for review (OWNER-INPUT before submission)**
1. Pick a test number nobody uses, for example a number you own but never give out.
2. On the userserver set `REVIEW_LOGIN_PHONE=+91XXXXXXXXXX` and `REVIEW_LOGIN_OTP=<4 digits>` and restart it (see DEPLOY.md). With both set, that one number gets the fixed code and no SMS is sent; limits and expiry still apply. Every other number is unchanged.
3. Enter the number and code only in App Store Connect → App Review Information and Play Console → App access. Never in the repository.
4. Remove both variables after approval.

**Text to paste**

> MACRA is a food delivery app for MACRA's own kitchens in Hyderabad, India. Sign in with the phone number and 4-digit code in the review credentials (no SMS is needed for this number).
>
> To place a test order: allow location or search for a serviceable address (for example a Madhapur, Hyderabad address near our kitchen), add a dish, open the cart and choose Cash on Delivery, or pay online with Razorpay test details if test mode is enabled for review. Delivery is limited to about 2 km by road from a kitchen; outside that area the app explains that we do not deliver yet.
>
> Payments are for physical food delivered to the customer, so in-app purchase does not apply (Guideline 3.1.3(e)). There is no social or third-party login, so Sign in with Apple is not required.
>
> Account deletion: Profile → Account Settings → Delete Account. It is refused only while an order is in progress. Web instructions: https://<api-host>/account-deletion
>
> Location is used only while the app is open, to find the delivery address and check coverage. Notifications are used for order updates.

**Before submitting:** a kitchen must be open during review hours, or the reviewer will see "Kitchen is currently closed" and cannot pay. Tell review the opening hours in the notes.
