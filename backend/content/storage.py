import mimetypes
import os
from urllib.parse import quote

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.core.files.storage import Storage


class VercelBlobStorage(Storage):
    """Store uploaded files in a public Vercel Blob store.

    On Vercel the SDK authenticates with the project OIDC token and BLOB_STORE_ID,
    which are set when a Blob store is connected to the project.
    """

    def _client(self):
        from vercel.blob import sync as blob
        return blob

    def _base_url(self):
        configured = getattr(settings, "VERCEL_BLOB_BASE_URL", "")
        if configured:
            return configured.rstrip("/")
        store_id = os.environ.get("BLOB_STORE_ID", "")
        if not store_id:
            raise ImproperlyConfigured("Connect a Vercel Blob store to the project (BLOB_STORE_ID is missing).")
        return f"https://{store_id.removeprefix('store_').lower()}.public.blob.vercel-storage.com"

    def _save(self, name, content):
        name = name.replace("\\", "/").lstrip("/")
        content_type = getattr(content, "content_type", None) or mimetypes.guess_type(name)[0] or "application/octet-stream"
        result = self._client().put_blob(
            name, content.read(), access="public", add_random_suffix=True, content_type=content_type,
        )
        return result.url

    def url(self, name):
        if not name:
            return ""
        if name.startswith(("http://", "https://")):
            return name
        return f"{self._base_url()}/{quote(name.lstrip('/'))}"

    def delete(self, name):
        if not name:
            return
        target = name if name.startswith(("http://", "https://")) else self.url(name)
        self._client().delete_blob(target)

    def exists(self, name):
        # The store adds a random suffix to every upload, so a name is never taken.
        return False

    def size(self, name):
        return self._client().head_blob(self.url(name)).size
