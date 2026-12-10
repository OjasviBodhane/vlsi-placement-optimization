# VLSI Placement Optimization Backend

This is the first, deliberately small backend milestone for the project. It
provides a FastAPI application, accepts BENCH circuit files, and converts their
connectivity into a graph. It does **not** run a GNN, NSGA-II, Edge AI ranking,
GNNExplainer, or physical placement optimization.

## What is included

- `app/main.py` creates the FastAPI application, general endpoints, and React
  development-server CORS settings.
- `app/routes/upload.py` validates and accepts circuit uploads.
- `app/routes/graph.py` parses an uploaded circuit and returns its graph.
- `app/routes/optimization.py` defines the optimization API. It responds with
  HTTP 501 and an explicit explanation until a real optimizer is integrated.
- `app/routes/auth.py` provides SQLite-backed signup, login, and current-user
  endpoints. Circuit and optimization endpoints require a valid Bearer token.
- `app/services/auth_service.py` stores Argon2-hashed account passwords and
  creates/verifies JWT access tokens.
- `app/services/circuit_service.py` handles file storage and deterministic
  parsing of the supported BENCH subset.
- `app/schemas/circuit.py` defines the Pydantic request and response models.
- `uploads/` is where uploaded files are stored.
- `requirements.txt` lists the packages needed to run this API.

Authentication requires `JWT_SECRET_KEY` to be set in the environment. The
user database is created at `data/users.sqlite3` by default; set
`AUTH_DATABASE_PATH` to use a different SQLite file. Access tokens expire
after 30 minutes by default; configure `JWT_ACCESS_TOKEN_MINUTES` to change it.
Uploaded circuits are scoped to the account that uploaded them; another
authenticated account receives the same not-found response as an unknown
circuit ID. Do not use a development secret in production.

The current parser supports the basic BENCH statements `INPUT(name)`,
`OUTPUT(name)`, and `net = GATE(input1,input2)`, with `#` comments. Uploads
must be `.bench` files or text files containing BENCH syntax, no larger than
10 MB. Graph nodes represent primary inputs and logic gates; directed edges
represent gate input connections.
Outputs are listed separately in the graph response. This is a connectivity
graph only, not a placed or optimized circuit.

Uploaded file bytes are saved under `uploads/` using generated names. The
mapping from circuit IDs to uploaded files is held in memory, so IDs stop
working when the backend restarts. Do not upload sensitive or proprietary
designs to an unsecured development server.

## Run on Windows (PowerShell)

Open PowerShell in the project folder, then run:

```powershell
cd "C:\Users\bodha\OneDrive\Pictures\Ojasvi Bodhane\VLSI-Placement -Optimization\backend"
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
$env:JWT_SECRET_KEY = python -c "import secrets; print(secrets.token_urlsafe(32))"
python -m uvicorn app.main:app --reload
```

If PowerShell blocks activation, allow it for this terminal only, then activate
the virtual environment again:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

When the server starts, open **http://127.0.0.1:8000/docs** for interactive API
documentation. Stop the server with `Ctrl+C`.

## Authentication and API access

Create an account with `POST /api/auth/signup`, then log in with
`POST /api/auth/login` to receive an access token. Send that token as
`Authorization: Bearer <access_token>` when calling circuit upload, circuit
information, graph processing, floorplan, or optimization endpoints. Use
`GET /api/auth/me` to validate the current token.

## Test each API in Swagger

1. **Welcome:** expand `GET /` and select **Try it out**, then **Execute**.
   The response should contain a welcome message.
2. **Health:** execute `GET /health`. The response should be `{"status":"ok"}`.
3. **Sign up and log in:** create an account with `POST /api/auth/signup`, then
   log in with `POST /api/auth/login`. Select **Authorize** in Swagger and enter
   the returned token prefixed by `Bearer `.
4. **Upload:** create a plain-text file named `sample.bench` with this content:

   ```text
   INPUT(a)
   INPUT(b)
   n1 = AND(a,b)
   OUTPUT(n1)
   ```

   Expand `POST /api/circuits/upload`, choose **Try it out**, select the file,
   and click **Execute**. Copy the `circuit_id` from the response.
5. **Prepare the graph:** expand
   `POST /api/circuits/{circuit_id}/process`, paste that ID into the path field,
   and click **Execute**. The response should contain two input nodes, one gate
   node, and two input-to-gate edges. This is parsed connectivity, not an AI
   prediction.
6. **Start optimization:** expand `POST /api/optimization/start`, use
   **Try it out**, and provide `{"circuit_id":"<the ID from upload>"}`. After
   the graph has been prepared, the response is HTTP 501 with
   `status: "not_implemented"`. No optimization is run.
7. **Retrieve results:** try `GET /api/optimization/{optimization_id}` and
   `GET /api/optimization/{optimization_id}/metrics` with any example ID. Both
   return HTTP 501; no result or candidate metrics are fabricated.

The upload endpoint returns HTTP 400 for an unsupported extension, an empty
file, or a file larger than 10 MB. The graph endpoint returns HTTP 404 for an
unknown upload ID and HTTP 422 when the file is not valid supported BENCH
syntax.

## React CORS configuration

By default, CORS allows `http://localhost:5173` and
`http://127.0.0.1:5173`. To use different development origins, set
`FRONTEND_ORIGINS` to a comma-separated list before starting Uvicorn, for
example:

```powershell
$env:FRONTEND_ORIGINS = "http://localhost:5173"
python -m uvicorn app.main:app --reload
```

## Next integration steps

Keep actual algorithms in separate service modules when they are added: a
graph-learning service for PyTorch/PyTorch Geometric, an optimization service
for NSGA-II/pymoo, a ranking service for scikit-learn/ONNX Runtime, and an
explanation service for GNNExplainer. Add those dependencies only when their
implementations are ready. Replace the HTTP 501 responses with real job state,
results, and candidate metrics at that point.
