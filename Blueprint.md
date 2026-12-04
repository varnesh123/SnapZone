# SNAPZONE — Complete Project Development Blueprint

## 1. Project Overview

Build a complete web application named **SnapZone**, a creative image upload, preview and gallery management platform.

The application must allow users to select images, preview them using JavaScript FileReader(), validate image files, upload them to a backend server and manage their uploaded image collection.

This is a two-person college project:

- Teammate 1: Backend development.
- Teammate 2: Frontend development.

The architecture must allow the backend to be developed, tested and pushed to GitHub independently before the frontend is completed.

Do not create a tightly coupled application.

## 2. Technology Stack

Frontend:
- HTML5
- CSS3
- Vanilla JavaScript
- JavaScript FileReader API
- CSS Grid and Flexbox

Backend:
- Python
- FastAPI
- SQLite
- SQLAlchemy
- Pillow for image verification

Other:
- REST API
- Git and GitHub
- Swagger/OpenAPI documentation

Avoid unnecessary frameworks and dependencies.

## 3. Application Design Philosophy

The interface must look like a professionally designed creative photography product.

Design direction: Editorial Darkroom.

Visual characteristics:
- Near-black or warm charcoal background.
- Off-white typography.
- Acid-lime accent colour.
- Bold editorial typography.
- Asymmetrical but balanced image arrangements.
- Minimal borders and carefully controlled spacing.
- Beautiful image-focused layouts.
- Subtle transitions and hover effects.

The interface must NOT resemble a generic AI-generated dashboard.

Avoid:
- Excessive gradients.
- Unnecessary glassmorphism.
- Random glowing effects.
- Oversized rounded cards everywhere.
- Excessive animations.
- Generic dashboard templates.
- Unnecessary decorative elements.

The result should feel intentional, modern, creative and usable.

## 4. Backend Requirements

Develop the backend independently.

Implement:

1. FastAPI application.
2. SQLite database.
3. Image metadata model.
4. Image upload endpoint.
5. Image listing endpoint.
6. Individual image details endpoint.
7. Image file-serving endpoint.
8. Image deletion endpoint.
9. Health-check endpoint.
10. Proper exception handling.
11. Input validation.
12. Automated backend tests.

API endpoints:

GET /api/health

POST /api/images

GET /api/images

GET /api/images/{id}

GET /api/images/{id}/file

DELETE /api/images/{id}

Image validation:
- JPEG, PNG and WebP only.
- Maximum 10 MB per image.
- Maximum 10 images per upload operation.
- Verify actual image content using Pillow.
- Reject corrupted and invalid images.
- Generate unique filenames.
- Prevent path traversal.
- Validate image dimensions.
- Never trust client-provided filenames or MIME types.

Store actual image files in a dedicated storage directory.

Store metadata in SQLite.

The backend must work independently and expose API documentation through Swagger UI.

## 5. Frontend Requirements

Develop the frontend independently using mock API data until the backend is ready.

Create:

- Main landing/gallery page.
- Image upload section.
- Drag-and-drop area.
- File selection interface.
- Image preview section.
- Gallery grid.
- Image details viewer.
- Delete confirmation.
- Search and sorting controls.
- Empty gallery state.
- Loading state.
- Error state.

Implement FileReader() for local image previews.

Before previewing, validate:
- File extension and MIME type.
- Actual file size.
- Allowed formats.
- Individual file errors.

Users must be able to:
- Select multiple images.
- Drag and drop images.
- Remove selected images.
- Preview images before uploading.
- Upload valid images.
- See individual upload progress.
- Retry failed uploads.
- View previously uploaded images.
- Search and sort the gallery.
- Open images in a larger viewer.
- Delete uploaded images.

Use CSS Grid for the gallery and ensure the application works on desktop, tablet and mobile.

## 6. Backend/Frontend Integration

Both teammates must follow the agreed REST API contract.

The frontend must use a separate api.js module for all backend communication.

Do not hardcode backend requests throughout different JavaScript files.

Use configurable API base URLs.

Implement:
- Loading states.
- Upload progress.
- Proper HTTP error handling.
- Empty responses.
- Network failure handling.
- Retry support.
- Image URL handling.

The frontend must preserve selected images when an upload fails.

After a successful upload, refresh the gallery using the backend response.

## 7. User Experience Requirements

Prioritize convenience and clarity.

Never silently discard selected files.

Display errors beside the affected images.

Allow valid images to proceed even when other selected images are invalid.

Confirm before deletion.

Provide understandable error messages.

Do not block the entire application because one image fails.

Prevent duplicate submissions.

Do not lose the current gallery when a request fails.

Provide useful empty states and loading indicators.

Ensure keyboard accessibility and adequate colour contrast.

## 8. GitHub Collaboration

Use a shared GitHub repository.

Recommended branches:
- main
- feature/backend
- feature/frontend

Backend teammate must be able to push a complete working backend without waiting for frontend development.

Frontend teammate must be able to develop independently using mock responses.

Integrate through pull requests.

Use meaningful commits.

Never force-push or rewrite shared history.

Include a proper .gitignore.

Never commit:
- Virtual environments.
- Secrets.
- Uploaded user images.
- Local database files.
- Temporary files.

## 9. Testing Requirements

Backend:
- Valid image uploads.
- Invalid file formats.
- Oversized images.
- Corrupted images.
- Empty files.
- Multiple uploads.
- Image retrieval.
- Image deletion.
- Missing image IDs.
- Storage and database consistency.

Frontend:
- FileReader preview.
- Invalid file handling.
- Multiple file selection.
- Drag-and-drop.
- Upload progress.
- API failures.
- Gallery rendering.
- Search and sorting.
- Responsive layout.

Integration:
- Upload and retrieve actual images.
- Verify persistence after browser refresh.
- Verify deletion.
- Verify error handling.
- Verify mobile usability.

## 10. Documentation

Create a comprehensive README containing:

- Project introduction.
- Features.
- Technology stack.
- Architecture overview.
- Folder structure.
- Installation instructions.
- Backend setup.
- Frontend setup.
- Running the application.
- API endpoints.
- Testing instructions.
- Git collaboration workflow.

Include all required environment variables and setup instructions.

## 11. Development Rules

Before writing code:

1. Inspect the existing repository.
2. Establish the project architecture.
3. Define the API contract.
4. Create the folder structure.
5. Define clear responsibilities for each teammate.

Do not implement everything in one tightly coupled file.

Keep frontend, backend, API communication and image-processing logic separated.

Use readable, maintainable code.

Avoid unnecessary abstractions and dependencies.

Do not introduce features that are outside the project scope unless they provide a clear user benefit.

Do not claim features are complete without testing them.

## 12. Final Objective

Deliver a fully functional, visually distinctive and reliable SnapZone application.

The finished product must demonstrate:
- Actual frontend/backend separation.
- JavaScript FileReader implementation.
- Client-side and server-side image validation.
- Persistent image storage.
- Responsive gallery design.
- REST API integration.
- GitHub collaboration and version history.

The project should be simple enough to understand and explain during a college demonstration, but polished enough to look like a real product.