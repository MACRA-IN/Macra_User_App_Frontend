# Checkout Review & Flow — Macra Food

## 1. Overview
The checkout flow provides a clear, high-trust pre-payment review screen consolidating delivery coordinates, arrival time, line items, and final billing breakdown.

## 2. Pre-Flight Checks
Before opening payment options, the checkout screen validates:
1. Customer authentication (redirects to login if guest).
2. Assigned kitchen operating status (prevents checkout if kitchen closed).
3. Delivery address validity and landmark instructions.
4. Minimum order threshold (₹150.00).
