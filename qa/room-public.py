"""One multi-seat API match. Local by default. No existing room can be supplied.

python3 qa/room-public.py                    # after node online/local.mjs
python3 qa/room-public.py --public-new-room --players 4  # deliberately create one public table
"""
import argparse
from collections import Counter
import json
import secrets
import sys
import time
import urllib.error
import urllib.request

PUBLIC = "https://des-game.alexqmcdonnell.workers.dev"
LOCAL = "http://127.0.0.1:4193"
NAMES = ["AmyQA", "BoQA", "CamQA", "DeeQA"]
RECONNECT_AT = {1: 1, 12: 2, 20: 3, 24: 0}


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def check(condition, reason):
    if not condition:
        raise RuntimeError(reason)


def match(public, n):
    checkpoints = {**RECONNECT_AT, **({6: 4, 16: 5} if n == 6 else {})}
    roster = (NAMES + ["EvaQA", "FredQA"])[:n]
    origin = PUBLIC if public else LOCAL
    code = "".join(secrets.choice("ABCDEFGHJKLMNPQRSTUVWXYZ23456789") for _ in range(10))
    keys = [secrets.token_hex(32) for _ in roster]
    clients = [urllib.request.build_opener(NoRedirect()) for _ in roster]
    counts = Counter()
    phases = Counter()
    latest = 0

    def request(i, action, status=200, **options):
        nonlocal latest
        if public:
            time.sleep(max(0, latest + 0.42 - time.monotonic()))
        latest = time.monotonic()
        payload = dict(code=code, token=keys[i], action=action, **options)
        req = urllib.request.Request(origin + "/api/table",
                                     data=json.dumps(payload).encode(),
                                     headers={"User-Agent": "DesGame-QA/1.0 (+https://github.com/alexqmcdonnell/des-game)", "Content-Type": "application/json", "Origin": origin})
        try:
            with clients[i].open(req, timeout=20) as res:
                check(res.status == status, "Unexpected HTTP success")
                data = json.load(res)
        except urllib.error.HTTPError as exc:
            check(exc.code == status, f"{action} returned HTTP {exc.code}")
            return
        check(data["code"] == code and data["me"] == i, "Incorrect room or seat")
        check(data["names"] == roster[:len(data["names"])], "Unexpected roster")
        if "snapshot" in data:
            snap = data["snapshot"]
            v = snap["v"]
            private = {"keys", "token", "seed", "deck", "hands", "moves"}
            check(not any(private.intersection(d) for d in (data, snap, v)), "Private fields leaked")
            check(all(not p.get("cards") and not p.get("hand") for p in v["players"]), "Hand exposed")
            check(all(e["i"] == 0 or e.get("hand") is None for e in v["log"]), "Hand index exposed")
            check(v["question"] or v["played"] is None, "Unconfirmed play exposed")
            counts["views"] += 1
        return data

    room = request(0, "create", name=roster[0])
    check(room["rev"] == 1 and room["names"] == roster[:1], "Expected a new room")
    for i in range(1, n):
        room = request(i, "join", name=roster[i])
        check(room["rev"] == i + 1, "Unexpected join")
    for i in range(1, n):
        room = request(i, "lobbyReady", game=0, value=True)
    last = request(0, "start", rev=room["rev"])
    print("PASS", n, "seats dealt on", "public site" if public else "localhost", flush=True)
    for step in range(240):
        rev = last["rev"]
        # At six seats, poll every client at checkpoints and only the
        # expected actor in between. Fall back to a full poll for private
        # reactions, whose actor is intentionally absent from public views.
        actor = None
        if n == 6 and step % 10 and step not in checkpoints and last["status"] != "finished":
            expected = (last["me"] + last["snapshot"]["v"]["active"]) % n
            view = last if last["me"] == expected else request(expected, "poll")
            if view["snapshot"]["v"]["question"]:
                actor = expected
                check(view["rev"] == rev, "Stale actor")
        if actor is None:
            seats = [last if last["me"] == i else request(i, "poll") for i in range(n)]
            views = [s["snapshot"]["v"] for s in seats]
            board = views[0]["players"]
            for i, (s, v) in enumerate(zip(seats, views)):
                check(s["rev"] == rev and s["status"] == last["status"], "Revision mismatch")
                check(v["players"] == board[i:] + board[:i], "Board mismatch")
                check(s["snapshot"]["trash"] == last["snapshot"]["trash"], "Discard mismatch")
                check(s["snapshot"]["deckCount"] == last["snapshot"]["deckCount"], "Draw pile mismatch")
            if not step:
                check([len(v["hand"]) for v in views] == [4] + [3] * (n - 1), "Incorrect initial hands")
            active = [i for i, v in enumerate(views) if v["question"]]
            if last["status"] == "finished":
                check(not active and phases["finalSwap"] == n, "Finale incomplete")
                winners = [sorted((w + i) % n for w in v["winners"]) for i, v in enumerate(views)]
                check(winners[0] and all(w == winners[0] for w in winners), "Winner mismatch")
                print("PASS", step, "accepted moves,", counts["views"], "private views checked,",
                      counts["reconnect"], "reconnects, 1 stale move rejected. Final revision", rev)
                print("Accepted choices", dict(phases))
                return
            check(len(active) == 1 or (len(active) == 2 and all(views[k]["question"]["type"] == "rps" for k in active)), "Unexpected simultaneous decisions")
            i = active[0]
            if step in checkpoints:
                seat = checkpoints[step] % n
                clients[seat] = urllib.request.build_opener(NoRedirect())
                check(request(seat, "poll") == seats[seat], "Reconnect changed private state")
                counts["reconnect"] += 1
            q = views[i]["question"]
        else:
            i = actor
            q = view["snapshot"]["v"]["question"]
        phase = q["type"]
        index = 0
        if phase == "play":
            # Exercise interactions early. Once six-player boards fill, pass
            # instead of always replacing the first card and reopening gaps.
            options = q["options"]
            k = 0
            if n == 6 and step > 24:
                k = next((k for k, o in enumerate(options) if o.get("pass")),
                         next((k for k, o in enumerate(options) if o.get("id") not in {8, 10, 12}), 0))
            index = [k, 0] if "hand" in options[k] else k
        elif phase == "rps":
            # Lower-numbered seat throws Rock, higher throws Paper to avoid endless ties.
            index = int(i > (i + q["j"]) % n)
        last = request(i, "move", rev=rev, index=index)
        check(last["rev"] == rev + 1, "Unexpected move revision")
        phases[phase] += 1
        if not step:
            request(i, "move", status=409, rev=rev, index=index)
            check(request(i, "poll") == last, "Duplicate changed state")
            print("PASS stale move rejected", flush=True)
        if (step + 1) % 10 == 0:
            print(step + 1, "accepted moves", flush=True)
    raise RuntimeError("Stopped at 240 moves")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--public-new-room", action="store_true",
                        help="Run one match against the public site in a fresh room")
    parser.add_argument("--players", type=int, choices=(2, 4, 6), default=4)
    args = parser.parse_args()
    try:
        match(args.public_new_room, args.players)
    except RuntimeError as error:
        sys.exit("FAIL " + str(error))
    except Exception as error:
        sys.exit("FAIL " + type(error).__name__)  # Never echo requests or credentials.
