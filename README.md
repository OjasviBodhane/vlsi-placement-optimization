# vlsi-placement-optimization
An explainable AI framework for VLSI chip placement optimization using GNN, NSGA-II, Edge AI and Explainable AI.

## Run the application locally

The React frontend communicates with the FastAPI backend at
`http://127.0.0.1:8000` by default. To use a different backend URL, copy
`.env.example` to `.env.local` and set `VITE_API_BASE_URL`.

In one terminal, start the backend from the `backend` directory:

```powershell
python -m pip install -r requirements.txt
.\.venv\Scripts\Activate.ps1
$env:JWT_SECRET_KEY = python -c "import secrets; print(secrets.token_urlsafe(32))"
python -m uvicorn app.main:app --reload
```

In another terminal, start the frontend from the project root:

```powershell
npm install
npm run dev
```

The frontend is available at `http://localhost:5173`, and the backend API
documentation is available at `http://127.0.0.1:8000/docs`. Upload `.bench`
circuits or BENCH-formatted `.txt` files for parsing, or `.v`/`.sv` RTL files
for synthesis with Yosys and graph extraction. Verilog files named `.v.txt`
are also recognized when uploaded through the Netlist Editor. GNN inference
and placement optimization are not implemented yet.

Create an account and log in through the frontend. The backend stores account
records in `backend/data/users.sqlite3` and requires the `JWT_SECRET_KEY`
environment variable for login and token validation. The signup, login, and
current-user endpoints are `POST /api/auth/signup`, `POST /api/auth/login`,
and `GET /api/auth/me`.

After uploading a Verilog `.v` or `.sv` file, the Floorplan Viewer requests
`GET /api/circuits/{circuit_id}/floorplan`. The backend uses the processed
Yosys graph to place each synthesized logic cell on a deterministic grid and
returns the original graph connections and I/O pins. This is an initial
placement only; it is not timing-, congestion-, or wirelength-optimized.
