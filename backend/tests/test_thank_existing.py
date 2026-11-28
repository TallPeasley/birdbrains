from birdbrains.mailer import MailError
from birdbrains.store import MemoryStore
from tools.thank_existing_subscribers import backfill


class Mail:
    def __init__(self, fail=False):
        self.sent, self.fail = [], fail

    def send(self, to, subject, text, html_body, idempotency_key=None):
        if self.fail:
            raise MailError("down")
        self.sent.append((to, subject, text, idempotency_key))


def _store():
    s = MemoryStore()
    users = [("ana", "premium", "cus_a"), ("ben", "max", "cus_b"), ("old", "pro", "cus_o"),
             ("free", "free", "cus_f"), ("tester", "max", None), ("kid", "premium", None), ("nomail", "premium", "cus_n")]
    for uid, plan, cus in users:
        s.put("users", uid, {"uid": uid, "name": uid.title() + " X", "plan": plan,
                             **({"stripeCustomerId": cus} if cus else {})})
    # ben already got one from checkout
    s.add_to_counter("thankyouemails", "cs_1", 1, limit=1, fields={"uid": "ben", "plan": "max"})
    return s


EMAILS = {"cus_a": "ana@example.com", "cus_b": "ben@example.com", "cus_o": "old@example.com"}


def test_dry_run_sends_nothing():
    store, mail, lines = _store(), Mail(), []
    c = backfill(store, EMAILS.get, mail, "https://f", "https://quark.study", send=False, out=lines.append)
    assert c == {"sent": 0, "would_send": 2, "already": 1, "no_email": 1, "failed": 0}
    assert mail.sent == [] and not store.query("thankyouemails", "uid", "ana")
    assert any("a***@example.com" in l for l in lines) and not any("ana@example.com" in l for l in lines)


def test_send_once_then_rerun_is_a_no_op():
    store, mail = _store(), Mail()
    c = backfill(store, EMAILS.get, mail, "https://f", "https://quark.study", send=True, out=lambda _: None)
    assert c["sent"] == 2 and sorted(m[0] for m in mail.sent) == ["ana@example.com", "old@example.com"]
    to_old = next(m for m in mail.sent if m[0] == "old@example.com")
    assert to_old[1] == "Thanks for choosing Quark Premium" and "being a Quark Premium subscriber" in to_old[2]
    assert to_old[3] == "thanks-existing-old"
    c = backfill(store, EMAILS.get, mail, "https://f", "https://quark.study", send=True, out=lambda _: None)
    assert c["sent"] == 0 and c["already"] == 3 and len(mail.sent) == 2


def test_failed_send_can_be_retried():
    store = _store()
    c = backfill(store, EMAILS.get, Mail(fail=True), "https://f", "https://quark.study", send=True, out=lambda _: None)
    assert c["failed"] == 2
    mail = Mail()
    assert backfill(store, EMAILS.get, mail, "https://f", "https://quark.study", send=True, out=lambda _: None)["sent"] == 2
