"""Offline, single-face comparison of a frontal photo and a neutral game portrait.

Run from the root of the checkout. The model must already be on disk.
No network access or file writes are needed for inference.
"""

import argparse
from hashlib import sha256
import json
from pathlib import Path
from statistics import mean

MODEL_SHA256 = "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff"
PRIVATE = Path("references/president")


def proportions(p):
    """Report 2D ratios, independent of resolution, crop and in-plane rotation."""
    def distance(i, j):
        return abs(p[i] - p[j])

    width = distance(234, 454)

    def bilateral(a, b, c, d):
        return (distance(a, b) + distance(c, d)) / 2

    values = {
        "iris_spacing": distance(468, 473),
        "eye_width": bilateral(33, 133, 263, 362),
        "eye_opening": bilateral(159, 145, 386, 374),
        "brow_to_iris": bilateral(105, 468, 334, 473),
        "nose_length": distance(168, 2),
        "nose_width": distance(98, 327),
        "mouth_width": distance(61, 291),
        "jaw_width": distance(172, 397),
        "cheek_width": distance(93, 323),
    }
    return {
        "face_width_px": round(width, 2),
        "face_width_to_height": round(width / distance(10, 152), 4),
        "percent_face_width": {k: round(v * 100 / width, 3) for k, v in values.items()},
    }


def aligned_error(reference, render):
    """Least-squares 2D rotation, uniform scale and translation, no reflection."""
    if len(reference) != len(render) or not reference:
        raise ValueError("Both inputs must have the same nonzero landmark count")
    source_centre = sum(render) / len(render)
    target_centre = sum(reference) / len(reference)
    source = [x - source_centre for x in render]
    target = [x - target_centre for x in reference]
    # One complex multiplier fits both rotation and isotropic scale.
    scale_rot = sum(x.conjugate() * y for x, y in zip(source, target)) / sum(
        abs(x) ** 2 for x in source
    )
    errors = [abs(scale_rot * x - y) for x, y in zip(source, target)]
    return 100 * mean(errors) / abs(reference[234] - reference[454])


def detect(detector, mp, path):
    image = mp.Image.create_from_file(str(path))
    faces = detector.detect(image).face_landmarks
    if len(faces) != 1 or len(faces[0]) != 478:
        raise ValueError(
            f"{path.name} requires exactly one front-facing face with 478 landmarks. "
            f"Found {len(faces)} face(s). Check the crop and orientation."
        )
    # Width and height must be applied separately on a non-square viewport.
    return [complex(p.x * image.width, p.y * image.height) for p in faces[0]]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", type=Path, default=PRIVATE / "face_landmarker.task")
    parser.add_argument("--reference", type=Path)
    parser.add_argument("--render", type=Path)
    parser.add_argument("--render-only", action="store_true", help="No reference access or comparison")
    parser.add_argument("--anchors", action="store_true", help="List selected render points in pixels")
    parser.add_argument("--person", choices=["main", "president"], default="president")
    parser.add_argument("--view", choices=["A", "B"], default="A")
    args = parser.parse_args()
    front = "front.jpg" if args.view == "A" else "no-glasses.jpg"
    picture = f"portrait-{args.view}.png" if args.person == "main" else "portrait.png"
    args.reference = args.reference or Path("references") / args.person / front
    args.render = args.render or Path("docs/characters") / args.person / "after" / picture
    if not args.render_only and not args.reference.is_file():
        parser.error(f"No reference at {args.reference}. Add the private image or use --render-only.")
    if not args.render.is_file():
        parser.error(f"No render at {args.render}")
    if not args.model.is_file() or sha256(args.model.read_bytes()).hexdigest() != MODEL_SHA256:
        parser.error(f"Missing or unexpected model at {args.model}. Use the documented release.")

    import mediapipe as mp
    vision = mp.tasks.vision
    options = vision.FaceLandmarkerOptions(
        base_options=mp.tasks.BaseOptions(model_asset_path=str(args.model)),
        num_faces=2,  # Reject ambiguous input instead of silently choosing a person.
        min_face_detection_confidence=0.35,
        min_face_presence_confidence=0.35,
    )
    with vision.FaceLandmarker.create_from_options(options) as detector:
        try:
            render = detect(detector, mp, args.render)
            report = {"mediapipe": mp.__version__, "points": len(render), "render": proportions(render)}
            if args.anchors:
                ids = [10, 234, 454, 93, 323, 172, 397, 152, 468, 473, 105, 334,
                       168, 2, 98, 327, 61, 291, 13, 14]
                report["render"]["anchors_px"] = {
                    i: [round(render[i].real, 2), round(render[i].imag, 2)] for i in ids
                }
            if not args.render_only:
                photo = detect(detector, mp, args.reference)
                report["reference"] = proportions(photo)
                report["mean_error_percent_reference_width"] = round(aligned_error(photo, render), 4)
        except (ValueError, RuntimeError, ZeroDivisionError) as err:
            parser.error(str(err))
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
