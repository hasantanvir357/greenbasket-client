# GreenBasket — Frontend Client

A modern, responsive full-stack online grocery store web application built with **Next.js**. Customers can browse branch-specific fresh groceries, manage their cart, place orders, cancel orders with a reason, and authenticate seamlessly using Email/Password or Google Sign-In.

## Live Demo
- **Live Site:** https://greenbasket-client-three.vercel.app
- **Backend API:** https://greenbasket-server-six.vercel.app
- **GitHub Repository:** https://github.com/hasantanvir357/greenbasket-client

## Tech Stack
- **Framework:** Next.js (App Router), React, TypeScript
- **Styling:** Tailwind CSS
- **Authentication:** Google Identity Services (OAuth 2.0) & JWT / HttpOnly Cookie Session
- **Icons & UI:** Lucide React (and configured UI components)
- **Deployment:** Vercel

## Key Features
- **Branch-Based Shopping:** Browse fresh groceries tailored to selected store branches (e.g., Mirpur, Dhanmondi).
- **Authentication & Authorization:** Unified Google Sign-In/Sign-Up and Email/Password auth across `/login` and `/register` with protected routes (`ProtectedRoute`) and clean session logout.
- **Role-Based Dashboards:** Dedicated experiences for **Customer**, **Store Manager**, and **Admin** roles.
- **Cart & Order Management:** Add/remove cart items, place orders, view order history, and cancel orders with reason selection.
- **Responsive Design:** Fully optimized for mobile, tablet, and desktop screens.

## Environment Variables
Create a `.env.local` file in the root directory and add:

```env
NEXT_PUBLIC_API_URL=[https://greenbasket-server-six.vercel.app](https://greenbasket-server-six.vercel.app)
NEXT_PUBLIC_GOOGLE_CLIENT_ID=155768328172-5t68s78qk8u7avii7gh7u26nc22t23me.apps.googleusercontent.com
