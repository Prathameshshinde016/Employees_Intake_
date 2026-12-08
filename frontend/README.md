# Employee Intake System — Frontend

Frontend application for the Employee Intake System.

## Technology Stack
- **Framework:** React 18
- **Language:** TypeScript 5.8
- **Build Tool:** Vite 8
- **Styling:** Tailwind CSS 3.4
- **Routing:** React Router DOM (v6)
- **Data Fetching:** TanStack React Query (v5) + Axios
- **Form Management & Validation:** React Hook Form + Zod
- **Icons:** Lucide React

## Project Structure
```
frontend/
├── src/
│   ├── components/       # Reusable UI components
│   ├── pages/            # Page-level components
│   ├── hooks/            # Custom React hooks (React Query, etc.)
│   ├── services/         # API integration services
│   ├── schemas/          # Zod validation schemas
│   ├── types/            # TypeScript type definitions
│   ├── lib/              # Client utilities & Axios instance
│   ├── App.tsx           # Root router and QueryClient setup
│   ├── main.tsx          # Application entrypoint
│   └── index.css         # Tailwind directives & global styling
├── index.html            # HTML template
├── package.json          # Dependencies & scripts
├── vite.config.ts        # Vite configuration & path aliases
├── tsconfig.json         # TypeScript configuration
└── README.md
```

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Development Server
```bash
npm run dev
```

### 3. Type Checking
```bash
npm run typecheck
```

### 4. Build Production Bundle
```bash
npm run build
```
