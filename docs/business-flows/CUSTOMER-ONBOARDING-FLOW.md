# Customer Onboarding Business Flow — Macra Food

## 1. Flow Diagram
```mermaid
flowchart TD
    AppLaunch[Application Launch] --> CheckToken{Auth Token in AsyncStorage?}
    CheckToken -- Yes --> RestoreSession[Restore Session & Navigate to /home]
    CheckToken -- No --> CheckOnboarded{Has Seen Onboarding?}
    CheckOnboarded -- Yes --> OpenLogin[Navigate to /login]
    CheckOnboarded -- No --> ShowOnboarding[Display /onboarding Carousel]
    ShowOnboarding --> GetStarted[Tap 'Get Started']
    GetStarted --> OpenLogin
    OpenLogin --> EnterPhone[Enter 10-digit Mobile Number]
    EnterPhone --> SendOTP[Call authRepository.sendOtp]
    SendOTP --> EnterOTP[Enter 6-digit OTP]
    EnterOTP --> VerifyOTP[Call authRepository.verifyOtp]
    VerifyOTP --> CheckAddr{Has Saved Addresses?}
    CheckAddr -- Yes --> SelectDefault[Set Default Address & Kitchen]
    SelectDefault --> OpenHome[/home]
    CheckAddr -- No --> PromptLocation[Navigate to /find-neighbourhood]
```
