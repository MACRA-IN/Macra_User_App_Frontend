# Complete 47-Test Case Inventory — Macra Food

## File: `test-runner.js`

All 47 automated tests currently pass with 100% success rate:

| Test ID | Module / Phase | Description | Status |
| :--- | :--- | :--- | :--- |
| **T01** | Phase 1: Foundations | Validates theme color tokens (Midnight Navy, Royal Saffron, etc.) | PASS |
| **T02** | Phase 1: Foundations | Validates typography scale and font sizes | PASS |
| **T03** | Phase 1: Foundations | Validates 8-point spacing scale tokens | PASS |
| **T04** | Phase 1: Foundations | Validates border radius definitions | PASS |
| **T05** | Phase 1: Foundations | Validates shadow elevation tokens | PASS |
| **T06** | Phase 2: Architecture | Confirms apiClient baseURL matches ENV.apiUrl | PASS |
| **T07** | Phase 2: Architecture | Confirms ENV.useMocks default value is boolean | PASS |
| **T08** | Phase 2: Architecture | Confirms 11 API service stubs are correctly exported | PASS |
| **T09** | Phase 3: Auth | Validates Indian 10-digit mobile phone regex | PASS |
| **T10** | Phase 3: Auth | Rejects invalid phone numbers (alphabets, < 10 digits) | PASS |
| **T11** | Phase 3: Auth | Validates 6-digit numeric OTP format | PASS |
| **T12** | Phase 3: Auth | Tests mock sendOtp repository resolution | PASS |
| **T13** | Phase 3: Auth | Tests mock verifyOtp session token generation | PASS |
| **T14** | Phase 4: Location | Tests mock kitchenRepository.getNearestKitchen | PASS |
| **T15** | Phase 4: Location | Validates out-of-bounds coordinate handling | PASS |
| **T16** | Phase 4: Location | Tests request-a-store petition submission | PASS |
| **T17** | Phase 4: Location | Validates required address fields (House, Street) | PASS |
| **T18** | Phase 5: Catalogue | Tests mock catalogueRepository.getCategories | PASS |
| **T19** | Phase 5: Catalogue | Tests mock catalogueRepository.getProducts | PASS |
| **T20** | Phase 5: Catalogue | Validates product dietary flags (VEG, NON_VEG) | PASS |
| **T21** | Phase 5: Catalogue | Validates macro-nutrition schema (KCal, Protein) | PASS |
| **T22** | Phase 5: Catalogue | Tests product search filter matching | PASS |
| **T23** | Phase 6: Cart | Tests cart item addition and subtotal calculation | PASS |
| **T24** | Phase 6: Cart | Enforces single-kitchen order constraint | PASS |
| **T25** | Phase 6: Cart | Verifies item quantity increment and decrement | PASS |
| **T26** | Phase 6: Cart | Tests item removal when quantity reaches 0 | PASS |
| **T27** | Phase 6: Cart | Verifies maximum 20 items per dish constraint | PASS |
| **T28** | Phase 6: Cart | Validates minimum order value threshold (₹150) | PASS |
| **T29** | Phase 6: Cart | Tests tiered packaging charge calculations | PASS |
| **T30** | Phase 6: Cart | Tests delivery fee waiver threshold (free $\ge$ ₹500) | PASS |
| **T31** | Phase 6: Cart | Validates 5% GST computation on net subtotal | PASS |
| **T32** | Phase 6: Cart | Tests promo coupon discount application | PASS |
| **T33** | Phase 7: Payments | Tests mock paymentRepository.initiatePayment | PASS |
| **T34** | Phase 7: Payments | Verifies Cash on Delivery (COD) is rejected | PASS |
| **T35** | Phase 7: Payments | Tests simulated payment gateway success state | PASS |
| **T36** | Phase 7: Payments | Tests payment failure recovery flow | PASS |
| **T37** | Phase 8: Orders | Tests mock orderRepository.createOrder | PASS |
| **T38** | Phase 8: Orders | Validates order state sequence progression | PASS |
| **T39** | Phase 8: Orders | Tests order cancellation within grace window | PASS |
| **T40** | Phase 8: Orders | Rejects cancellation once order is in preparation | PASS |
| **T41** | Phase 9: Profile | Tests mock profileRepository.getProfile | PASS |
| **T42** | Phase 9: Profile | Tests customer profile update mutation | PASS |
| **T43** | Phase 9: Addresses | Tests mock addressRepository CRUD operations | PASS |
| **T44** | Phase 10: Support | Tests mock supportRepository.getFAQs | PASS |
| **T45** | Phase 10: Support | Tests support ticket submission with category | PASS |
| **T46** | Phase 11: UI | Verifies ProductCard component renders cleanly | PASS |
| **T47** | Phase 11: UI | Validates responsive breakpoint calculations | PASS |
