"""Local OWL tracker: geometry-only candidate intervals, no audio."""
import argparse, json, math
from pathlib import Path
import cv2
import mediapipe as mp
import numpy as np

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("video")
    parser.add_argument("output")
    a=parser.parse_args()
    cap=cv2.VideoCapture(a.video)
    if not cap.isOpened():
        raise RuntimeError("Cannot open video")
    fps=cap.get(cv2.CAP_PROP_FPS)
    if not math.isfinite(fps) or abs(fps-25)>0.1:
        cap.release()
        raise RuntimeError("Expected 25 fps video")
    prev=None
    last_scene=None
    last_pose=None
    breaks=[]
    motion=[]
    detected=0
    usable=[]
    openings=[]
    pairs=[(13,14),(78,308),(82,87),(312,317),(61,291)]
    try:
        with mp.solutions.face_mesh.FaceMesh(max_num_faces=2,refine_landmarks=False) as mesh:
            while True:
                ok,frame=cap.read()
                if not ok: break
                h,w=frame.shape[:2]
                scene=cv2.resize(cv2.cvtColor(frame,cv2.COLOR_BGR2GRAY),(64,36),interpolation=cv2.INTER_AREA)
                breaks.append(last_scene is not None and cv2.absdiff(last_scene,scene).mean()>255*.225)
                last_scene=scene
                result=mesh.process(cv2.cvtColor(frame,cv2.COLOR_BGR2RGB))
                # Avoid assigning one person's speech to another at a crossing.
                if result.multi_face_landmarks:
                    detected+=1
                if not result.multi_face_landmarks or len(result.multi_face_landmarks)!=1:
                    usable.append(False)
                    openings.append(0.)
                    prev=None
                    last_pose=None
                    motion.append(float("nan"))
                    continue
                pts=np.array([[p.x*w,p.y*h] for p in result.multi_face_landmarks[0].landmark])
                scale=max(float(np.linalg.norm(pts[33]-pts[263])),1.)
                vec=np.array([np.linalg.norm(pts[i]-pts[j])/scale for i,j in pairs])
                width=float(np.linalg.norm(pts[61]-pts[291]))
                pose=(pts[1]/[w,h],max(1.,width))
                if last_pose is not None:
                    breaks[-1]=bool(breaks[-1] or np.linalg.norm(pose[0]-last_pose[0])>.13 or
                                    abs(math.log(pose[1]/last_pose[1]))>.35)
                last_pose=pose
                sides=[np.linalg.norm(pts[1]-pts[i]) for i in [234,454]]
                usable.append(width>=38 and min(sides)>=.43*max(sides))
                openings.append(float(np.linalg.norm(pts[13]-pts[14]))/max(width,1.))
                motion.append(float(np.linalg.norm(vec-prev)) if prev is not None else float("nan"))
                prev=vec
    finally:
        cap.release()
    n=len(motion)
    if not n: raise RuntimeError("No decodable video frames")
    smooth=np.full(n,np.nan)
    for i in range(n):
        window=np.asarray(motion[max(0,i-3):i+4])
        good=window[np.isfinite(window)]
        if len(good)>=3: smooth[i]=np.median(good)
    cuts=[0]
    while n-cuts[-1]>150:
        ideal=cuts[-1]+100
        choices=[i for i in range(ideal-25,min(ideal+25,n-50)+1) if usable[i] and np.isfinite(smooth[i])]
        cuts.append(min(choices,key=lambda i:(smooth[i],abs(i-ideal))) if choices else ideal)
    cuts.append(n)
    segments=[]
    for x,y in zip(cuts,cuts[1:]):
        # A permissive activity gate is still not evidence of a particular word.
        readable=y-x>=7 and all(usable[x:y]) and max(openings[x:y])-min(openings[x:y])>=.075
        segments.append(dict(start_frame=x,end_frame=y,start=x/fps,end=y/fps,readable=bool(readable),
                             context_safe=bool(readable and not any(breaks[x:y]))))
    out=dict(visual_only=True,fps=fps,frames=n,face_coverage=round(100*detected/n,2),segments=segments)
    Path(a.output).write_text(json.dumps(out,indent=2),encoding="utf-8")
    print(json.dumps(out,indent=2))
if __name__=="__main__": main()
