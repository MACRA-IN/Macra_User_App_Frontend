/**
 * Terms of Use screen.
 * Payment and cancellation rules mirror the server (macra-server orders/service.js cancelOrder).
 * Final wording is subject to legal review (OWNER-INPUT, store-readiness/fixes/DECISIONS.md).
 */

import React from 'react';
import ENV from '../config/env';
import LegalDocument from '../components/common/LegalDocument';

const SECTIONS = [
  {
    heading: 'About these terms',
    paragraphs: [
      `These terms apply when you use the ${ENV.appName} app to order food. ${ENV.appName} is operated by ${ENV.legalEntity}, Hyderabad, India. By creating an account or placing an order you agree to these terms and to our Privacy Policy.`,
    ],
  },
  {
    heading: 'Our service',
    paragraphs: [
      `${ENV.appName} prepares meals in its own kitchens and delivers them through delivery partners. We deliver only within our delivery area, currently about 2 km by road from a ${ENV.appName} kitchen. The app automatically assigns the nearest open kitchen for your address, and one order is prepared by one kitchen.`,
    ],
  },
  {
    heading: 'Your account',
    paragraphs: [
      'You sign in with your mobile number and a one-time password. Keep your phone secure and give correct delivery details. You must be at least 18 years old to place orders. You can delete your account at any time in Account Settings, except while an order is in progress.',
    ],
  },
  {
    heading: 'Prices and payment',
    paragraphs: [
      'Prices, delivery fees, packaging charges and applicable taxes are shown before you place an order. You can pay online through our payment partner Razorpay (UPI, cards, net banking, wallets) or choose Cash on Delivery where it is offered. For Cash on Delivery, please pay the delivery partner the amount shown in the app.',
    ],
  },
  {
    heading: 'Delivery times',
    paragraphs: [
      'The delivery time shown is an estimate based on the kitchen\u2019s current orders, preparation time and road distance. Traffic, weather and other events can cause delays.',
    ],
  },
  {
    heading: 'Cancellations and refunds',
    bullets: [
      { label: 'Online payment', text: 'An order can be cancelled in the app until it is paid. Once payment is confirmed, the kitchen starts preparing it and it cannot be cancelled in the app.' },
      { label: 'Cash on Delivery', text: 'An order can be cancelled in the app until the kitchen accepts it.' },
      { label: 'Refunds', text: 'If we cannot complete a paid order, or an item is missing or wrong, contact support. Approved refunds go back to the original payment method, usually within 5\u20137 working days depending on your bank.' },
    ],
  },
  {
    heading: 'Food, nutrition and allergens',
    paragraphs: [
      'Nutrition values are estimates based on our recipes. Our kitchens handle milk, eggs, nuts, peanuts, soy, wheat (gluten), sesame and other allergens, so we cannot guarantee that a dish is free of them. If you have an allergy, check the dish details and contact support before ordering.',
    ],
  },
  {
    heading: 'Acceptable use',
    paragraphs: [
      'Do not misuse the app, place fake orders, abuse coupons, or harass kitchen staff or delivery partners. We may suspend accounts that do.',
    ],
  },
  {
    heading: 'Liability',
    paragraphs: [
      'To the extent the law allows, our responsibility for any order is limited to the amount you paid for that order. Nothing in these terms limits your rights as a consumer under Indian law.',
    ],
  },
  {
    heading: 'Changes, law and disputes',
    paragraphs: [
      'We may update these terms and will show the new effective date in the app. These terms are governed by the laws of India, and the courts of Hyderabad, Telangana have jurisdiction. Please contact support first so we can try to resolve any issue.',
    ],
  },
];

export default function TermsScreen() {
  return (
    <LegalDocument
      title="Terms of Use"
      effectiveLine="Effective date: 24 December 2026 \u2022 Version 1.1"
      sections={SECTIONS}
      contact={{
        title: `${ENV.appName} Customer Support`,
        lines: [ENV.legalEntity, `Email: ${ENV.supportEmail}`, 'Hyderabad, Telangana, India'],
      }}
    />
  );
}
