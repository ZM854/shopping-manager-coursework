# Shopping Manager

Shopping Manager is a web application for keeping personal shopping lists, sharing copies by link, and organizing recipes. It started as a university coursework project in backend web development.

## Features

- **Accounts.** Register with email verification, sign in, and sign out.
- **Shopping lists.** Create multiple named lists, add items with optional quantities and units, and mark items as purchased. Mark or unmark all items or clear a list in one action.
- **Sharing by link.** Share a snapshot of a list and choose whether to keep purchase marks. Signed-in recipients can import an independent copy that they can edit separately.
- **Personal recipes.** Create, view, edit, and delete recipes with a category, cooking time, ingredients, and preparation steps. Reorder preparation steps in the editor.

## Tech Stack

- **Frontend.** React, TypeScript, Vite, and CSS Modules.
- **Backend.** Go with Gin and PostgreSQL.
- **Local environment.** Docker Compose, Nginx and SeaweedFS.

## Getting Started

Install Git and Docker with the Compose plugin, then start Docker and clone the repository.

```sh
git clone https://github.com/ZM854/shopping-manager-coursework.git
cd shopping-manager-coursework
```

Copy the root `.env.example` to `.env`. The template already contains the credentials for the local demo.

Both modes apply database migrations on startup. PostgreSQL is available on the internal Docker network. Open the [app](http://localhost:5173) and use [Mailpit](http://localhost:8025) to find the activation email after registering. If a host port is already in use, set a free port with `APP_PORT`, `MAILPIT_PORT`, or `S3_PORT` in `.env`.

### Build and run

Build and start the application in Docker.

```sh
docker compose up --build -d --wait
```

Stop it with `docker compose down`.

### Run in development mode

Start the development stack. Air rebuilds the Go server when you edit backend code, and Vite reloads frontend changes.

```sh
docker compose -f compose.yaml -f compose.dev.yaml up --build -d --wait
```

Stop it with `docker compose -f compose.yaml -f compose.dev.yaml down`.

#### Local tools and dependencies

Install Go 1.26.4 and Node.js 22.21.0 with npm. Docker uses container images with their own toolchains in both modes. If you run the backend directly on your machine, also install FFmpeg and ffprobe.

From the repository root, install the Go modules and frontend packages.

```sh
cd backend
go mod download
cd ../frontend
npm ci
cd ..
```
