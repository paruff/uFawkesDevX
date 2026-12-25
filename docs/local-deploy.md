# Deploy an app on your machine

`make deploy` puts one commit of an app into an environment on this machine. Staging and
production are two copies of the app, each with its own settings and port.

## Try it

With the stack up (`make up`) and [Cookiecutter](https://cookiecutter.readthedocs.io) installed:

```bash
cookiecutter templates/python-flask-app --no-input project_name="My App" project_slug="my-app"
cd my-app && git init && git add . && git commit -m "First version" && cd ..

make deploy APP=my-app ENV=staging
make deploy APP=my-app ENV=production
curl http://localhost:8092/
```

To deploy an earlier commit again, name it:

```bash
make deploy APP=my-app ENV=production VERSION=<commit>
```

To remove an environment: `docker compose -p my-app-production down`.

## What it does

1. Takes the image, `score.yaml` and `deploy/<environment>.env` from the commit. Changes you
   haven't committed are not deployed. An image is built once and used in every environment.
2. Asks the Score service's container to turn `score.yaml` into a Compose file.
3. Starts it with your own Docker access, and waits up to 60 seconds for `/health`
   (`HEALTH_TIMEOUT` changes that).

The generated files are in `.deployments/<app>/<environment>/`.

| Exit code of `scripts/deploy.sh` | Meaning |
| --- | --- |
| 0 | Healthy |
| 1 | Deployed, but not healthy. It prints the last log lines and the command to go back |
| 2 | Nothing was changed: a bad argument, a spec that was refused, or a failed build |

## Settings

`deploy/<environment>.env` holds `HOST_PORT` and any variable the app needs there. The file
is in Git, so put no passwords or keys in it. A new file, like `deploy/test.env`, is a new
environment.

## DORA metrics

With uFawkesObs running, set its address and production deployments are counted:

```bash
export DORA_INGESTION_URL=http://localhost:8088
```

The app appears as `local/<app>`. Lead time runs from the first commit that production
didn't have yet. Deploying an earlier commit counts as a deployment and gets no lead time.
Staging sends nothing.

## Limits

- Each deploy has a gap of a second or so: Compose replaces the container.
- A release that isn't healthy stays in place until you deploy another one.
- It serves one port per app, on this machine only (`127.0.0.1`).
- The Score service has no Docker socket. Giving it one would let anything that can reach
  its API control this machine.
