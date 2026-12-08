import uvicorn

if __name__ == "__main__":
    print("Starting Employee Intake Backend on http://0.0.0.0:8004 (accessible on local network) ...")
    uvicorn.run("app.main:app", host="0.0.0.0", port=8004, reload=True)
