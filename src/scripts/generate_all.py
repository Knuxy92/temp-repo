from build_notebooks import TITLES
from builders_1 import build_1
from builders_2 import build_2
from builders_3 import build_3

BUILDERS = [build_1, build_2, build_3]


def main() -> None:
    for builder in BUILDERS:
        builder()

    print("built:", ", ".join(TITLES))


if __name__ == "__main__":
    main()
