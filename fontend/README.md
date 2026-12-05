# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.

# E-Commerce & Inventory Management System

Full-stack web application for product catalog, inventory management, authentication, and order processing built for portfolio showcase.

## Tech Stack

- **Frontend:** React, Vite, React Router (`react-router-dom`)
- **Backend:** Node.js, Express, JWT (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv`
- **Database:** MySQL (`mysql2`)

## Key Features

- User registration and login with password hashing (`bcryptjs`) and JWT authentication
- Role-based access control (`admin` and `customer`)
- Product CRUD and stock management with MySQL transactions and row locking (`FOR UPDATE`)
- Order creation with server-side price validation, stock deduction, and order history lookup

## Project Structure

```text
.
├── backend/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── db.js
│   ├── server.js
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   └── App.jsx
│   └── .env.example
├── database/
│   └── inventory_shop.sql
└── .gitignore