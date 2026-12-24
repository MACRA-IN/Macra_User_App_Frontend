/**
 * Privacy Policy screen.
 * Describes the data the app and its services actually handle (see store-readiness/store-listing/
 * data-safety.md and app-privacy.md, which must stay in step with this text).
 * Final wording is subject to legal review (OWNER-INPUT, store-readiness/fixes/DECISIONS.md).
 */

import React from 'react';
import ENV from '../config/env';
import LegalDocument from '../components/common/LegalDocument';

const SECTIONS = [
  {
    heading: 'Who we are',
    paragraphs: [
      `${ENV.appName} is a food ordering and delivery service in Hyderabad, operated by ${ENV.legalEntity} ("we", "us"). This policy explains what personal data the ${ENV.appName} app and its services collect, why, who we share it with, how long we keep it, and the choices you have.`,
    ],
  },
  {
    heading: 'Information we collect',
    bullets: [
      { label: 'Account', text: 'Your mobile number (used to sign in with a one-time password), your name, and optionally your email address, date of birth and gender.' },
      { label: 'Delivery addresses', text: 'The addresses you save, the map pin location, landmarks and delivery instructions.' },
      { label: 'Location', text: 'Your device location, only while you use the app and only if you allow it, to find your address, check whether we deliver there and assign the nearest kitchen. We do not track your location in the background.' },
      { label: 'Orders', text: 'What you order, prices, coupons, order status, ratings, reviews and invoices.' },
      { label: 'Payments', text: 'For online payments, the payment status and reference numbers returned by our payment partner. For Cash on Delivery, whether the cash was collected. We never see or store your full card number, CVV, UPI PIN or bank passwords.' },
      { label: 'Support', text: 'Messages and photos you send to our support team, and chat messages with your delivery partner for an order.' },
      { label: 'Device', text: 'A push notification token, device model, operating system and app version, used to send order updates and keep the app working.' },
    ],
  },
  {
    heading: 'How we use it',
    bullets: [
      { text: 'To create and secure your account and keep you signed in.' },
      { text: 'To check delivery availability, assign a kitchen and delivery partner, estimate delivery time and deliver your order.' },
      { text: 'To take payment, issue invoices and handle refunds.' },
      { text: 'To send order updates and, if you allow it, offers. You can turn off offer notifications at any time.' },
      { text: 'To answer support requests, prevent fraud and misuse, and meet legal and tax obligations.' },
    ],
    paragraphs: [
      'We do not sell your personal data. We do not use third-party advertising or analytics tracking in the app.',
    ],
  },
  {
    heading: 'Who we share it with',
    bullets: [
      { label: 'Kitchens', text: 'The kitchen preparing your order receives the items and your order number.' },
      { label: 'Delivery partners', text: 'The delivery partner for your order receives your name, phone number, delivery address and location for that order only.' },
      { label: 'Service providers', text: 'Razorpay (online payments), an SMS provider (sign-in codes), Google Maps Platform (address search and maps), Apple and Google push notification services, and our cloud hosting and database providers. They process data only to provide their service to us.' },
      { label: 'Authorities', text: 'When the law requires it.' },
    ],
  },
  {
    heading: 'How long we keep it',
    paragraphs: [
      'We keep your account data while your account is active. When you delete your account, we delete or anonymise your name, phone number, email, saved addresses, device and push tokens, and chat messages. We keep order, payment and invoice records for as long as tax and accounting laws require (Indian GST law requires invoices to be kept for at least 72 months), without your contact details.',
    ],
  },
  {
    heading: 'Your choices and rights',
    bullets: [
      { label: 'Access and correction', text: 'View and edit your profile and addresses in the app at any time.' },
      { label: 'Delete your account', text: 'Profile > Account Settings > Delete Account. You can also ask us by email. Deletion is not possible while an order is in progress.' },
      { label: 'Location and notifications', text: 'You can turn these permissions off in your phone settings. Without location you can still choose an address by searching or on the map.' },
      { label: 'Grievances', text: 'Contact our grievance officer at the address below. We reply within the time required by law.' },
    ],
  },
  {
    heading: 'Security and children',
    paragraphs: [
      'Data is sent over encrypted connections and sign-in tokens are stored in your device\u2019s secure storage. The app is not meant for children under 18; we do not knowingly collect their data.',
    ],
  },
  {
    heading: 'Changes to this policy',
    paragraphs: [
      'We will update this page when our practices change and show the new effective date. Significant changes will be notified in the app.',
    ],
  },
];

export default function PrivacyPolicyScreen() {
  return (
    <LegalDocument
      title="Privacy Policy"
      effectiveLine="Effective date: 24 December 2026 \u2022 Version 1.1"
      sections={SECTIONS}
      contact={{
        title: `${ENV.appName} Privacy & Grievance Officer`,
        lines: [ENV.legalEntity, `Email: ${ENV.privacyEmail}`, `Support: ${ENV.supportEmail}`, 'Hyderabad, Telangana, India'],
      }}
    />
  );
}
