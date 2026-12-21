import io

from PIL import Image

from conftest import auth


def shot(fmt="PNG", exif=False):
    img = Image.new("RGB", (400, 300), "white")
    buf = io.BytesIO()
    if exif:
        e = Image.Exif()
        e[0x010F] = "PhoneMaker"  # camera make
        img.save(buf, fmt, exif=e)
    else:
        img.save(buf, fmt)
    return buf.getvalue()


def report(client, uid="alex", files=None, **data):
    body = {"category": "payment", "message": "Checkout said my card failed but I was charged."} | data
    return client.post("/bug-reports", data=body, files=files or [], headers=auth(uid))


def test_report_with_screenshots_is_stored_clean(client, family, deps):
    r = report(client, files=[("files", ("a.jpg", shot("JPEG", exif=True), "image/jpeg")),
                              ("files", ("b.png", shot(), "image/png"))], page="/plans")
    assert r.status_code == 201, r.text
    rid = r.json()["reportId"]
    doc = deps.store.get("bugreports", rid)
    assert doc["category"] == "payment" and doc["page"] == "/plans" and doc["uid"] == "alex"
    assert len(doc["screenshots"]) == 2
    with Image.open(io.BytesIO(deps.storage.read_bytes(doc["screenshots"][0]))) as img:
        assert not img.getexif()  # hidden photo data dropped


def test_report_needs_sign_in_and_valid_fields(client, family):
    assert client.post("/bug-reports", data={"category": "payment", "message": "x"}).status_code == 401
    assert report(client, category="nonsense").status_code == 422
    assert report(client, message="   ").status_code == 422
    too_many = [("files", (f"{i}.png", shot(), "image/png")) for i in range(5)]
    assert report(client, files=too_many).status_code == 422
    assert report(client, files=[("files", ("x.png", b"not an image", "image/png"))]).status_code == 422


def test_daily_limit(client, family):
    for _ in range(10):
        assert report(client).status_code == 201
    assert report(client).status_code == 429


def test_owner_reads_reports_with_the_growth_key(client, family, deps):
    deps.growth_key = "g"
    rid = report(client, files=[("files", ("b.png", shot(), "image/png"))]).json()["reportId"]
    assert client.get("/internal/bug-reports").status_code == 401
    rows = client.get("/internal/bug-reports", headers={"X-Growth-Key": "g"}).json()
    assert rows[0]["reportId"] == rid and rows[0]["screenshots"] == 1 and rows[0]["email"]
    img = client.get(f"/internal/bug-reports/{rid}/screenshots/1", headers={"X-Growth-Key": "g"})
    assert img.status_code == 200 and img.headers["content-type"] == "image/png"
    assert client.get(f"/internal/bug-reports/{rid}/screenshots/2", headers={"X-Growth-Key": "g"}).status_code == 404


def test_delete_my_data_removes_reports(client, family, deps):
    rid = report(client, files=[("files", ("b.png", shot(), "image/png"))]).json()["reportId"]
    path = deps.store.get("bugreports", rid)["screenshots"][0]
    assert client.delete("/me", headers=auth("alex")).status_code == 204
    assert deps.store.get("bugreports", rid) is None
    try:
        deps.storage.read_bytes(path)
        assert False, "screenshot still stored"
    except Exception:
        pass
