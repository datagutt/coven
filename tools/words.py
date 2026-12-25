#!/usr/bin/env python3
"""Looks whether Coven's own words have their translations (libs/words).

  tools/words.py             lists texts without a translation, translations that nothing uses any more, and those
                             whose {names} differ from the English. The last two fail, and so does what this can't
                             follow; a missing translation is only told, so that nobody has to know Norwegian.
  tools/words.py --release   fails for a missing translation too.

Texts are what stands in the code inside .t("..."), .fill("...", ..), .count(n, "one", "many"), words.mark("...") and
words.numbered("...", n).
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
WORDS = ROOT / "libs/words"
# These have the language itself, not texts.
RULES = {"words.blood", "english.blood", "made_up.blood"}
ESCAPES = {"n": "\n", "t": "\t", "r": "\r", "0": "\0"}
CALL = re.compile(r"(?:\b(?:a|tongue|[kmp]\.words)\.(t|fill|count)|\bwords\.(mark|numbered))\($")
# A limit with a name, as in "There can be $MAX_RULES rules.", which `known` finds as "There can be {n} rules.".
LIMITED = re.compile(r'"([^"$\\]*)\$(?:[A-Z][A-Z0-9_]*\b|\{(?:\w+\.)*[A-Z][A-Z0-9_]*\})([^"$\\]*)"')


def tokens(code, at=0, inside=False):
    """The code from `at` on as (what, text, place): strings, and everything else a character at a time. Comments
    are left out. `inside` ends at the brace that closes a "${...}". Returns them and where it ended."""
    out, depth = [], 0
    while at < len(code):
        c = code[at]
        if code.startswith("//", at):
            at = code.find("\n", at) if "\n" in code[at:] else len(code)
            continue
        raw = re.compile(r'\br(#*)"').match(code, at)
        if raw and (at == 0 or not (code[at - 1].isalnum() or code[at - 1] == "_")):
            end = code.index('"' + raw.group(1), raw.end())
            out.append(("text", code[raw.end():end], at))
            at = end + 1 + len(raw.group(1))
        elif code.startswith('"""', at):
            end = code.index('"""', at + 3)
            out.append(("text", code[at + 3:end], at))
            at = end + 3
        elif c == '"':
            text, inner, start, at = "", [], at, at + 1
            plain = True
            while code[at] != '"':
                if code[at] == "\\":
                    if code[at + 1] == "u":
                        end = code.index("}", at)
                        text += chr(int(code[at + 3:end], 16))
                        at = end + 1
                    else:
                        text += ESCAPES.get(code[at + 1], code[at + 1])
                        at += 2
                elif code.startswith("$$", at):
                    text, at = text + "$", at + 2
                elif code.startswith("${", at):
                    more, at = tokens(code, at + 2, True)
                    inner, plain = inner + more, False
                elif code[at] == "$" and re.match(r"[A-Za-z_]", code[at + 1]):
                    text, at, plain = text + "$", at + 1, False
                else:
                    text, at = text + code[at], at + 1
            at += 1
            out.append(("text" if plain else "filled", text, start))
            # What is in "${...}" is code of its own, which can look up texts too.
            out += [("code", "\n", start)] + inner + [("code", "\n", start)]
        elif c == "'" and re.compile(r"'(\\u\{\w+\}|\\.|[^\\'])'").match(code, at):
            at = code.index("'", at + 2 if code[at + 1] != "\\" else at + 3) + 1
            out.append(("code", "0", at))
        else:
            if inside and c == "}" and depth == 0:
                return out, at + 1
            depth += (c == "{") - (c == "}")
            out.append(("code", c, at))
            at += 1
    return out, at


def arguments(toks, i):
    """The arguments of the call whose bracket was just opened, each without the spaces around it."""
    all_, now, depth = [], [], 0
    while i < len(toks):
        what, text, _ = toks[i]
        if what == "code":
            if text in ")]}" and depth == 0:
                break
            depth += (text in "([{") - (text in ")]}")
            if text == "," and depth == 0:
                all_, now, i = all_ + [now], [], i + 1
                continue
        if what != "code" or text.strip():
            now.append(toks[i])
        i += 1
    return all_ + [now]


def names(text):
    return set(re.findall(r"\{(\w+)\}", text))


def look(code, where, texts, counts, wrong, literals):
    """Collects the texts in one file."""
    toks, _ = tokens(code)
    before = ""
    for i, (what, text, at) in enumerate(toks):
        if what != "code":
            before = ""
            literals.add(text)
            limited = LIMITED.match(code, at)
            if what == "filled" and limited:
                literals.add("{n}".join(limited.groups()))
            continue
        before = (before + text)[-40:]
        call = CALL.search(before)
        if not call:
            continue
        kind = call.group(1) or call.group(2)
        place = f"{where}:{code.count(chr(10), 0, at) + 1}"
        args = arguments(toks, i + 1)
        wanted = args[1:3] if kind == "count" else args[:1]
        if len(wanted) != (2 if kind == "count" else 1) or any(len(w) != 1 or w[0][0] != "text" for w in wanted):
            wrong.append(f"{place}: {kind}() takes a plain text that stands right there. For others there is known().")
        elif kind == "count":
            one, many = wanted[0][0][1], wanted[1][0][1]
            counts.setdefault(many, (one, place))
            if names(one) - names(many):
                wrong.append(f"{place}: one and many have different names.")
        else:
            texts.setdefault(wanted[0][0][1], place)
            note = re.search(r"\S#(.*)", wanted[0][0][1], re.S)
            if note and not re.fullmatch(r"[A-Za-z][A-Za-z ]*", note.group(1)):
                wrong.append(f"{place}: what follows the # would be taken for a note and not shown. Put it in a {{name}}.")
            if kind in ("mark", "numbered") and re.search(r"\S#", wanted[0][0][1]):
                wrong.append(f"{place}: a marked text can't have a note, which would be shown.")


def table(code):
    """The translations in a language's file: (English, [forms], line), with one form unless it is about numbers."""
    toks, _ = tokens(code)
    out = []
    for i, (what, text, at) in enumerate(toks):
        if (what, text) != ("code", "("):
            continue
        args = arguments(toks, i + 1)
        if len(args) != 2 or len(args[0]) != 1 or args[0][0][0] != "text":
            continue
        forms = [t for w, t, _ in args[1] if w != "code"]
        if forms:
            many = args[1][0][:2] == ("code", "[")
            out.append((args[0][0][1], forms, many, code.count("\n", 0, at) + 1))
    return out


def main():
    release = "--release" in sys.argv[1:]
    if [x for x in sys.argv[1:] if x != "--release"]:
        sys.exit(__doc__)
    texts, counts, wrong, elsewhere = {}, {}, [], set()
    for folder in ("client", "phone", "server", "libs"):
        for path in sorted((ROOT / folder).rglob("*.blood")):
            if path.name.endswith("_tests.blood") or path.parent == WORDS:
                continue
            look(path.read_text("utf-8"), path.relative_to(ROOT), texts, counts, wrong, elsewhere if folder in ("server", "libs") else set())
    missing = 0
    for path in sorted(WORDS.glob("*.blood")):
        if path.name in RULES or path.name in ("package.blood", "words_tests.blood"):
            continue
        language, seen = path.stem, set()
        for english, forms, many, line in table(path.read_text("utf-8")):
            place = f"{path.relative_to(ROOT)}:{line}"
            if (english, many) in seen:
                wrong.append(f"{place}: there twice: {english!r}")
            seen.add((english, many))
            # What the server says is looked up as it comes, so its texts count wherever they stand there.
            if english not in (counts if many else texts) and (many or english not in elsewhere):
                wrong.append(f"{place}: nothing uses this any more: {english!r}")
            for n, form in enumerate(forms):
                has, should = names(form), names(english)
                # "1 melding" needn't say its number.
                if has != should and not (many and n == 0 and has | {"n"} == should):
                    wrong.append(f"{place}: has {sorted(has)} where the English has {sorted(should)}: {english!r}")
        for all_, many in ((texts, False), (counts, True)):
            for english in all_:
                if (english, many) not in seen:
                    missing += 1
                    place = all_[english][1] if many else all_[english]
                    print(f"{place}: not in {language}: {english!r}")
    # What Android shows is in files of its own kind.
    android = [set(re.findall(r'<string name="(\w+)"', (ROOT / f"phone/res/{of}/words.xml").read_text("utf-8"))) for of in ("values", "values-nb")]
    for name in sorted(android[0] ^ android[1]):
        wrong.append(f"phone/res: only one of the words.xml has: {name!r}")
    for line in wrong:
        print(line)
    print(f"{len(texts) + len(counts)} texts, {missing} without a translation, {len(wrong)} wrong")
    sys.exit(1 if wrong or (release and missing) else 0)


if __name__ == "__main__":
    main()
