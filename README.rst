========
takrmapi
========

RASENMAEHER integration API for TAK server

Client downloads in 1.19
------------------------

The client UI downloads named mission packages for ``atak``, ``itak``, and
``tak-tracker``. WinTAK uses the ``atak`` package. Both the ZIP endpoint and
ephemeral downloads use the same variant check. The legacy
``/api/v1/tak-datapackages`` file, bundle, and listing routes have been removed.
Direct callers of those routes receive HTTP 404. Treat the template directories
as operator-controlled content and mount deployment overrides read-only.

User certificate keys default to EC P-256. Set ``TI_TAK_CERTS_KTYPE=RSA`` in
the container environment to generate RSA user keys instead. Changing this setting
does not rotate existing user keys or change the TAK server's JWT signing identity.

TAK client packages trust the internal CFSSL intermediate and root from
``/ca_public/ca_chain.pem``. Override this path with ``TI_TAK_CA_CHAIN_PATH``
when using a different mount. The chain must include the root CA.

Mount the HTTPS chain at ``/le_certs/rasenmaeher/fullchain.pem``.
Use ``TI_TAK_LE_CHAIN_PATH`` to override this path.
The client trust store includes both chains and all CA certificates in
``*.pem`` files directly under ``takrmapi/templates/ca/``.
The default package supplies Let's Encrypt ISRG Root X1 there.

For private HTTPS, replace the contents of that directory in your container
layer. Include the same private root that ATAK uses for the first download.
Keep any public roots that the deployment still needs. Move existing extra
CA files from other template directories into ``ca/``. The generator ignores
subdirectories. Each file can contain multiple public CA certificates.
Keep private keys out of this directory.

The CA bundle is written as a **Java compatible** PKCS12 truststore
(``pkcs12.serialize_java_truststore``, see ``takutils/pkcs12_helpers.py``): only
trusted certificate entries are visible to Java based clients, a plain
certificate-only PKCS12 is parsed happily by OpenSSL but shows up as an empty
keystore in ATAK. Entries get deterministic SHA-256 fingerprint aliases and are
deduplicated, the HTTPS leaf certificate of the fullchain is left out. The
encryption profile (3DES, SHA1 HMAC) is chosen for interoperability, the
truststore holds no private keys. The users own certificate keeps the normal
key + certificate serialization.

The bundle is named ``<deployment>_rasenmaeher_ca-public.p12`` in the mission
packages so that packages from different deployments do not overwrite each
other's CA chains in the client. Override the basename (without the ``.p12``
suffix) with ``TI_TAK_CA_CERT_NAME`` if needed.

The users own certificate is shipped as ``<deployment>_<callsign>.p12`` for the
same reason. The callsign shown in the client and the password of the PKCS12
file are still the plain callsign.

The Android tab of the UI offers "Auto import package", which makes ATAK
download the client package itself. ATAK must already trust the HTTPS
certificate of the deployment for that. Set ``TI_UI_ATAK_AUTO_IMPORT=false`` in
the container environment to hide the button and its onboarding step, for
example when the certificate comes from a private CA. Users then download the
ZIP in the browser and import it in ATAK. The API endpoints stay as they are.

Two settings move the links that leave the deployment, for networks that cannot
reach the public sites. ``TI_DOCS_BASE_URL`` (default
``https://docs.opendefence.fi``) is the start of the guide links in the product
descriptions. ``TI_DOWNLOADS_BASE_URL`` (default
``https://arkipublic.blob.core.windows.net/ohjelmistot``) is where the UI
expects client installers. Today the WinTAK download uses it, as
``<base>/WinTAK-CIV-latest.zip``. The ATAK and iTAK links still go to the app
stores.

Mission package manifests must list both PKCS12 files **before** ``server.pref``.
ATAK installs the manifest contents in order and starts validating the TAK stream
as soon as the preferences are loaded, so the certificates have to be in
``/atak/cert`` by then.

The ATAK preferences bind the certificates to the connection with the indexed
``caLocation0``, ``caPassword0``, ``certificateLocation0`` and ``clientPassword0``
entries in ``cot_streams``; ATAK does a host specific CA lookup for the HTTPS
endpoints and finds nothing when only the global defaults are set. The global
``com.atakmap.app_preferences`` entries are kept as well for compatibility. The
iTAK and WinTAK templates are deliberately left with the global entries only,
the indexed form has not been verified with those clients.


Docker
------

Production uses ``eclipse-temurin:25-jre-noble`` and Python 3.12 to load
``UserManager.jar`` from the TAK Server 5.9 distribution. The JDK and compilers
remain in build and development stages for building PyJNIus wheels.
Runtime wheels are installed offline with uv into ``/opt/venv``; neither uv nor
the wheel archives are retained in the production image. ``JAVA_HOME`` points
PyJNIus to the JRE, including ``libjvm.so``. The ``JAVA_RUNTIME_IMAGE`` build
argument accepts a compatible Ubuntu Noble Java 25 runtime for testing.

For more controlled deployments and to get rid of "works on my computer" -syndrome, we always
make sure our software works under docker.

It's also a quick way to get started with a standard development environment.

SSH agent forwarding
^^^^^^^^^^^^^^^^^^^^

We need buildkit_::

    export DOCKER_BUILDKIT=1

.. _buildkit: https://docs.docker.com/develop/develop-images/build_enhancements/

And also the exact way for forwarding agent to running instance is different on OSX::

    export DOCKER_SSHAGENT="-v /run/host-services/ssh-auth.sock:/run/host-services/ssh-auth.sock -e SSH_AUTH_SOCK=/run/host-services/ssh-auth.sock"

and Linux::

    export DOCKER_SSHAGENT="-v $SSH_AUTH_SOCK:$SSH_AUTH_SOCK -e SSH_AUTH_SOCK"

Creating a development container
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Build image, create container and start it::

    docker build --ssh default --target devel_shell -t takrmapi:devel_shell .
    docker create --name takrmapi_devel -v `pwd`":/app" -it `echo $DOCKER_SSHAGENT` takrmapi:devel_shell
    docker start -i takrmapi_devel

pre-commit considerations
^^^^^^^^^^^^^^^^^^^^^^^^^

If working in Docker instead of native env you need to run the pre-commit checks in docker too::

    docker exec -i takrmapi_devel /bin/bash -c "uv run prek install --install-hooks"
    docker exec -i takrmapi_devel /bin/bash -c "uv run prek run --all-files"

You need to have the container running, see above. Or alternatively use the docker run syntax but using
the running container is faster::

    docker run --rm -it -v `pwd`":/app" takrmapi:devel_shell -c "uv run prek run --all-files"

Test suite
^^^^^^^^^^

You can use the devel shell to run py.test when doing development, for CI use
the "tox" target in the Dockerfile::

    docker build --ssh default --target tox -t takrmapi:tox .
    docker run --rm -it -v `pwd`":/app" `echo $DOCKER_SSHAGENT` takrmapi:tox

Production docker
^^^^^^^^^^^^^^^^^

There's a "production" target as well for running the application, remember to change that
architecture tag to arm64 if building on ARM::

    docker build --ssh default --target production -t takrmapi:amd64-latest .
    docker run -it --name takrmapi takrmapi:amd64-latest

Development
-----------

TLDR:

- Create and activate a Python 3.11 virtualenv (assuming virtualenvwrapper)::

    mkvirtualenv -p `which python3.11` my_virtualenv

- change to a branch::

    git checkout -b my_branch

- install uv: https://docs.astral.sh/uv/getting-started/installation/
- Install project deps and pre-commit hooks::

    uv sync
    uv run prek install
    uv run prek run --all-files

- Ready to go.

Remember to activate your virtualenv whenever working on the repo, this is needed
because pylint and mypy pre-commit hooks use the "system" python for now (because reasons).

Product credentials
-------------------

The TAK initializer provisions the product certificate through RMAPI and CFSSL.
Mount its credentials volume at ``/data/persistent`` in this container too.
``container-init.sh`` checks for ``public/mtlsclient.pem`` and
``private/mtlsclient.key`` before starting; it does not consume the manifest's
single-use CSR token. Start ``takinit`` before the TAK services and this bridge.

CoT revocation enforcement
--------------------------

The default entrypoint supervises a JNI subscription watcher alongside the HTTP
workers. It disconnects revoked or unregistered TLS certificate identities and
persists both of each user's certificate fingerprints across restarts.
See `subscription guard operation and limitations <docs/subscription-guard.md>`_
for configuration, health reporting, and the asynchronous disconnect window.

Versioning
----------

Versioning is handled with bump-my-version_. To increment, use ``bump-my-version bump <patch/minor/major>``.

You can use ``bump-my-version show-bump`` to see how each option would affect the version.

.. _bump-my-version: https://github.com/callowayproject/bump-my-version

TAK federation
--------------

RMAPI itself can call these internal routes with its product mTLS identity.
End-user certificates and requests marked ``X-Rasenmaeher-Proxy: productproxy``
are rejected. These routes do not accept or interpret external JWTs.

* ``POST /api/v1/federation/trust`` installs the peer's intermediate CA and
  ensures the requested local ``default`` group directions. It accepts an
  optional ``direction`` of ``INBOUND``, ``OUTBOUND`` or ``BOTH`` (the default).
* ``POST /api/v1/federation/outgoing`` requires that trust first, then ensures
  an enabled v2/TLS connection to ``tak.<peer>`` on port 9001. Either single
  direction is sufficient for the server to initiate the connection.

Both require ``{"remote_base": "peer.example.org"}``. The authority may
include an HTTPS port, such as ``peer.example.org:4439``. Schemes, paths,
credentials, IP literals, ``tak.`` prefixes and self-federation are rejected.
Hostnames are lowercased and explicit port 443 is removed. The first DNS label
becomes the display name, with hyphens replaced by underscores; it must fit
TAK's 30-character limit. Cross-domain peers are supported.

The caller must run trust on both deployments before calling outgoing on
**exactly one**. This service does not select the initiating server or create a
reverse connection. Existing equivalent connections, including those with a
different display name, are reused. Conflicting or disabled definitions are
preserved and return 409.

Responses return ``success``, ``operation``, canonical ``remote_base`` and
``changed``. Trust also returns ``ca_fingerprint``, ``group`` and the observed
``directions`` in inbound, outbound order.
Outgoing returns ``display_name``, ``address``, ``port``, ``protocol_version``,
``enabled`` and ``connection_status`` (a string or null). HTTP 200 means the
configuration was read back successfully, including a no-op. It does not prove
traffic delivery or persistence across a TAK restart.

Application errors use ``detail`` with ``code``, ``stage``, ``message`` and
``may_have_changed``. Status codes are 403 for authorization, 422 for invalid
input, 409 for missing trust or conflicts, 502 for upstream/readback failures,
503 for local resources or lock contention, and 504 for timeouts. A timeout or
partial failure can follow a successful write: retry the same desired state.
The service never removes existing trust or rolls back other admin changes.

Operations have a 20-second total budget, 5-second HTTP timeouts, and up to
3 seconds to acquire ``TI_TAK_CERTS_FOLDER/federation.lock`` on the shared TAK
volume. All bridge workers serialize federation changes with this file lock;
manual TAK UI changes must be coordinated separately.

The public CA downloader uses verified HTTPS, no redirects and no client
credentials. It accepts exactly one current PEM intermediate CA smaller than
1 MiB, with CA basic constraints and signing key usage when present. For a
development peer, provide an HTTPS CA bundle through ``SSL_CERT_FILE`` containing
both system roots and the development HTTPS CA. Do not disable verification or
use the local TAK admin TLS helper for this download.

Upgrading existing federations
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Omitting ``direction`` still requests ``BOTH``. Trust now checks the
requested CA's default grants and the peer's existing live groups before its
first write, including when a peer rotates its CA. TAK copies CA group defaults
when it creates a peer record, so changing those defaults leaves existing peer
groups as they were. The trust operation preserves those settings and checks
again after applying a change. The dialing deployment remains independent of
the requested direction.

Resolve a 409 conflict in TAK before retrying.

* ``groups_conflict`` means an existing CA grant includes a direction outside
  the request, even if the CA certificate was removed from the truststore.
* ``peer_groups_conflict`` means a peer record has different default directions,
  or its group mapping is enabled or unverified.
* ``peer_identity_conflict`` means TAK's live or saved peer identity is ambiguous,
  such as duplicate records left by a certificate rotation.
* ``trust_required`` means outgoing setup needs the peer CA and at least one
  default grant. ``outgoing_conflict`` means an existing outgoing definition is
  incompatible or ambiguous. ``tak_conflict`` means Marti rejected a conflict.

A 502 indicates unavailable or unverifiable state.

* ``peer_readback_failed`` means the mounted CoreConfig is unreadable, remains
  malformed after one retry, or lacks its federation section. The trust
  operation uses it to detect duplicate peer records hidden by Marti's
  name-based listing. If ``TI_TAKCL_CORECONFIG_PATH`` points to
  ``CoreConfig.xml``, the saved ``CoreConfig_config.xml`` takes precedence
  when present.
* ``ca_readback_failed``, ``groups_readback_failed`` and
  ``outgoing_readback_failed`` mean the expected local configuration could
  not be verified after attempted setup.
* ``federation_upstream_error`` means the peer CA or a response from Marti
  could not be validated. ``tak_error`` means Marti rejected a request or
  returned an HTTP error.

Two-peer one-way acceptance
^^^^^^^^^^^^^^^^^^^^^^^^^^^

Use fresh deployments A and B with default-group clients and no federation
between them.

1. On A, send trust with B's ``remote_base`` and ``direction: OUTBOUND``. On B,
   send trust with A's ``remote_base`` and ``direction: INBOUND``. Verify the
   CA fingerprint and single returned direction on each side.
2. On B only, call outgoing with A's ``remote_base``. Wait for the connection
   to report ``CONNECTED``. Retry trust on both sides and verify each returns
   its original direction with ``changed: false``.
3. Send a uniquely identified default-group CoT event on A and verify a local
   observer sees it on B. Send a different event on B. Verify a local observer
   on B receives it and A's observer does not receive it during the same
   observation window. Check both local observers with local control events.

The automated tests use a Marti double to verify grants, conflicts, retries
and outgoing configuration. The client observations above verify live CoT
delivery.
