# mostly healthy(ish)

*Eat some stuff. Do a bit of walking.*

A responsive food, fitness and lifestyle tracking application designed to make everyday healthy habits feel more manageable, flexible and sustainable.

**[View live application](https://mostly-healthy-ish.pages.dev/)**

## About the project

I designed and developed mostly healthy(ish) to solve a problem I experienced personally: existing health and fitness tracking applications often feel overly complicated, restrictive or cluttered.

I wanted to create a more approachable alternative that brings nutrition tracking, exercise, weight monitoring, meal planning and shopping lists together in one place, without encouraging an all-or-nothing approach to healthy living.

The project combines my interests in frontend development, user-centred design and building digital products that solve real problems.

## Features

### Personal dashboard
- Daily calorie and nutritional progress
- Customisable nutrition and activity targets
- Weight, steps and exercise summaries
- Weekly calorie overview and calorie banking

### Food and activity diary
- Daily food logging with adjustable portion sizes
- Reusable personal food library
- Optional tracking of protein, carbohydrates, fibre and fat
- Weight and step tracking
- Exercise logging with optional distance and duration
- Daily completion and rest day functionality

### Recipe book
- Create, edit and save personal recipes
- Ingredient quantities and portion scaling
- Recipe categories and favourites
- Nutritional information per portion
- Original recipe source links

### Meal planning and shopping
- Weekly meal planner
- Integration with saved foods and recipes
- Daily nutritional summaries
- Automatically generated shopping lists
- Combined ingredient quantities and shopping categories
- Manual shopping list entries and clipboard export

### Statistics and personalisation
- Historical weight trends and weekly averages
- Adjustable reporting periods
- Customisable daily targets
- Metric and imperial measurement options
- Responsive desktop and mobile layouts
- Installable mobile web app experience

## Technology stack

| Technology | Purpose |
|---|---|
| React 19 | Component-based frontend |
| JavaScript | Application logic |
| Vite | Development environment and production builds |
| CSS Modules | Scoped component styling |
| React Router | Client-side routing |
| Supabase | PostgreSQL database and authentication |
| Recharts | Statistical data visualisation |
| Lucide React | Interface icons |
| Fontsource | Self-hosted variable fonts |
| Cloudflare Pages | Hosting and deployment |
| Git and GitHub | Version control |
| ESLint | Code quality and consistency |

## Design approach

The application was designed around simplicity, flexibility and accessibility.

A warm colour palette, clear visual hierarchy, approachable language and consistent interface components create a less clinical experience than traditional fitness tracking applications.

Key design principles include:

- Mobile-first usability
- Clear and consistent navigation
- Reusable interface components
- Accessible forms and interactive elements
- Flexible tracking preferences
- Meaningful feedback without unnecessary complexity
- Clear distinction between missing data and zero values

## Application architecture

The codebase is organised into reusable components, page-level views, authentication context, custom hooks, database services and utility functions.

```text
src/
├── assets/
├── components/
├── context/
├── hooks/
├── lib/
├── pages/
├── styles/
├── utils/
├── App.jsx
└── main.jsx
```

Application logic is separated from presentation where appropriate, improving maintainability and reducing code duplication.

Shared components and utility functions support consistent nutrition calculations, measurement conversions, authentication forms, dialogs and date handling.

## Database and security

The application uses a relational PostgreSQL database through Supabase.

The database includes 11 tables covering:

- User profiles and personal targets
- Daily logs, food entries and exercise entries
- Saved foods
- Recipes and recipe ingredients
- Meal planning
- Shopping lists and shopping list items

Security measures include:

- Supabase authentication and email verification
- Password reset functionality
- Protected application routes
- Row-level security across all application tables
- User-specific data access policies
- Restricted anonymous database permissions
- Restricted database function execution permissions
- Foreign key constraints and ownership validation
- Environment-based configuration
- Exclusion of local environment files from version control

Database access controls were tested using separate user accounts and simulated authenticated and anonymous database roles, including attempts to access or modify another user's data.

Historical food entries retain their nutritional values independently of subsequent changes to saved foods.

## Performance and code quality

The application underwent a structured review focused on performance, accessibility, maintainability and security.

Optimisations included:

- Route-based lazy loading and code splitting
- Deferred loading of statistical charting dependencies
- Replacement of the dashboard chart with a lightweight CSS-based visualisation
- Optimised relational database queries
- Parallel data fetching
- Reusable authentication, nutrition and dialog components
- Removal of unused code
- Self-hosted variable fonts
- Accessibility improvements

### Lighthouse results

Mobile Lighthouse audits of the deployed dashboard showed the following improvements:

| Category | Initial score | Latest score |
|---|---:|---:|
| Performance | 85 | 97 |
| Accessibility | 95 | 100 |
| Best practices | 100 | 100 |
| SEO | 91 | 100 |

### Additional improvements

| Metric | Before | After |
|---|---:|---:|
| Main JavaScript bundle | 1,094.93 kB | 493.37 kB |
| Code duplication | 3.46% | 1.18% |
| Dashboard database requests | Up to 5 | 3 |

Code quality checks included ESLint, Knip, jscpd, production build verification and npm dependency auditing.

At the time of review, npm audit reported zero known dependency vulnerabilities.

Lighthouse results represent individual test runs and may vary depending on device and network conditions.

## Getting started

### Prerequisites

- Node.js compatible with Vite 8
- npm
- A Supabase project

### Installation

Clone the repository:

```bash
git clone https://github.com/Kat-Mann-tech/mostly-healthy-ish.git
cd mostly-healthy-ish
```

Install dependencies:

```bash
npm install
```

Create a `.env.local` file using `.env.example` as a template:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

The application requires a configured Supabase database, including the relevant tables, relationships, functions, authentication settings and row-level security policies. Environment variables alone are not sufficient to initialise the backend.

Start the development server:

```bash
npm run dev
```

### Available commands

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |
| `npm run build -- --mode analyse` | Generate a bundle analysis report |

## Future development

Potential future enhancements include:

- Expanded nutrition and activity statistics
- Recipe importing from external websites
- Additional reporting and data export options
- Continued usability testing and accessibility improvements

## Author

**Kat Mann**

Frontend Developer | UI/UX Design

My background in the charity sector and social work informs my approach to technology: understanding people's needs, simplifying complex processes and creating accessible, purposeful digital experiences.

- [Portfolio](https://katmann.co.uk/)
- [GitHub](https://github.com/Kat-Mann-tech)
