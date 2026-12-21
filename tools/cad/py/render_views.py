"""Render an assembly STEP from fixed views, off screen, with VTK (part of the CAD environment).

Usage: render_views.py <job.json>

job: {step, out_dir, size: [w, h], views: [{name, label, eye: [x, y, z], up: [x, y, z],
      clip: null | {origin: [x, y, z], normal: [x, y, z]}, enclosure_opacity}]}

Frame: the assembly's own (tools/cad/enclosure.ts: X short axis, Y long axis, Z from the lid to
the face). `eye` is the direction the camera looks FROM, toward the assembly's centre; the camera
is parallel-projected and fitted to the whole assembly. A `clip` keeps the side of the plane its
normal points to (a cut-away). Bodies named enclosure-* are drawn at the view's
enclosure_opacity; every other body is opaque, coloured by the letters of its name so that parts
of one kind share a colour. Prints {images: [{file, label}]}.
"""
import json
import os
import sys
import zlib

import cadquery as cq
import vtk

from xcaf import components

COLOURS = {
    "enclosure": (0.72, 0.72, 0.75),
    "pcb": (0.12, 0.42, 0.22),
    "daisy": (0.15, 0.3, 0.6),
    "POT": (0.62, 0.62, 0.66),
    "SW": (0.85, 0.85, 0.2),
    "LED": (0.9, 0.15, 0.15),
    "J": (0.22, 0.22, 0.24),
}


def colour(name):
    for k, c in COLOURS.items():
        if name.startswith(k):
            return c
    prefix = "".join(ch for ch in name if ch.isalpha())
    h = zlib.crc32(prefix.encode())
    return (0.35 + (h & 0xFF) / 512, 0.35 + ((h >> 8) & 0xFF) / 512, 0.35 + ((h >> 16) & 0xFF) / 512)


def polydata(shape):
    verts, tris = cq.Shape.cast(shape).tessellate(0.05, 0.3)
    points = vtk.vtkPoints()
    for v in verts:
        points.InsertNextPoint(v.x, v.y, v.z)
    cells = vtk.vtkCellArray()
    for t in tris:
        cells.InsertNextCell(3)
        for i in t:
            cells.InsertCellPoint(i)
    pd = vtk.vtkPolyData()
    pd.SetPoints(points)
    pd.SetPolys(cells)
    normals = vtk.vtkPolyDataNormals()
    normals.SetInputData(pd)
    normals.SetFeatureAngle(40)
    normals.Update()
    return normals.GetOutput()


def actor(pd, name, view):
    source = pd
    if view.get("clip"):
        plane = vtk.vtkPlane()
        plane.SetOrigin(*view["clip"]["origin"])
        plane.SetNormal(*view["clip"]["normal"])
        clip = vtk.vtkClipPolyData()
        clip.SetInputData(pd)
        clip.SetClipFunction(plane)
        clip.Update()
        source = clip.GetOutput()
    mapper = vtk.vtkPolyDataMapper()
    mapper.SetInputData(source)
    a = vtk.vtkActor()
    a.SetMapper(mapper)
    p = a.GetProperty()
    p.SetColor(*colour(name))
    p.BackfaceCullingOff()
    if name.startswith("enclosure"):
        p.SetOpacity(view["enclosure_opacity"])
    return a


def render(meshes, view, size, out):
    ren = vtk.vtkRenderer()
    ren.SetBackground(1, 1, 1)
    ren.SetUseDepthPeeling(1)
    ren.SetMaximumNumberOfPeels(8)
    win = vtk.vtkRenderWindow()
    win.SetOffScreenRendering(1)
    win.SetAlphaBitPlanes(1)
    win.SetMultiSamples(0)
    win.AddRenderer(ren)
    win.SetSize(*size)
    for name, pd in meshes:
        ren.AddActor(actor(pd, name, view))
    cam = ren.GetActiveCamera()
    cam.ParallelProjectionOn()
    cam.SetFocalPoint(0, 0, 0)
    cam.SetPosition(*view["eye"])
    cam.SetViewUp(*view["up"])
    ren.ResetCamera()
    win.Render()
    grab = vtk.vtkWindowToImageFilter()
    grab.SetInput(win)
    grab.Update()
    w = vtk.vtkPNGWriter()
    w.SetFileName(out)
    w.SetInputConnection(grab.GetOutputPort())
    w.Write()


def main():
    with open(sys.argv[1]) as f:
        job = json.load(f)
    os.makedirs(job["out_dir"], exist_ok=True)
    meshes = [(name, polydata(shape)) for name, shape in components(job["step"])]
    images = []
    for view in job["views"]:
        out = os.path.join(job["out_dir"], f"{view['name']}.png")
        render(meshes, view, job["size"], out)
        images.append({"file": out, "label": view["label"]})
    print(json.dumps({"images": images}))


main()
