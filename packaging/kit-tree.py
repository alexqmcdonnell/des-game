"""Make or verify a gift archive. Never publishes or changes the worktree."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path, PurePosixPath
from subprocess import check_output
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import os

ROOT = Path(__file__).resolve().parents[1]


def contents(archive):
    # The publisher chooses the outer folder name. All inner paths must match.
    with ZipFile(archive) as source:
        tops = set()
        seen = set()
        for item in source.infolist():
            if item.is_dir():
                continue
            path = PurePosixPath(item.filename)
            assert not path.is_absolute() and len(path.parts) > 1
            assert not any(part in ('..', '.git') for part in path.parts)
            tops.add(path.parts[0])
            assert len(tops) == 1
            key = '/'.join(path.parts[1:])
            assert key not in seen
            seen.add(key)
            yield key, source.read(item)
        assert {'Start here.html', 'Report.html', 'Guide.html', 'print-all.pdf'} <= seen


def manifest(archive):
    return {name: sha256(data).hexdigest() for name, data in contents(archive)}


def tree(archive, index):
    # Use a private index so a release cannot stage edits to the main game.
    def git(*args, data=None):
        return check_output(['git', *args], cwd=ROOT, input=data,
                            env=dict(os.environ, GIT_INDEX_FILE=index)).decode().strip()

    entries = []
    for name, data in contents(archive):
        blob = git('hash-object', '-w', '--stdin', data=data)
        entries.append(f'100644 {blob}\t{name}\0')
    git('update-index', '-z', '--index-info', data=''.join(entries).encode())
    return git('write-tree')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('kit', type=Path)
    parser.add_argument('--verify', type=Path, help='Compare with a downloaded ZIP')
    args = parser.parse_args()
    if args.verify:
        a, b = manifest(args.kit), manifest(args.verify)
        changed = sorted(k for k in a.keys() | b.keys() if a.get(k) != b.get(k))
        if changed:
            raise SystemExit('Different files: ' + ', '.join(changed))
        print(f'{len(a)} files match by name and SHA-256')
    else:
        with TemporaryDirectory() as folder:
            print(tree(args.kit, str(Path(folder) / 'index')))
