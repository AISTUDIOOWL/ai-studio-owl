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
    if abs(fps-25)>0.1:
        raise RuntimeError("Expected 25 fps video")
    prev=None
    motion=[]
    detected=0
    pairs=[(13,14),(78,308),(82,87),(312,317),(61,291)]
    try:
        with mp.solutions.face_mesh.FaceMesh(max_num_faces=1,refine_landmarks=False) as mesh:
            while True:
                ok,frame=cap.read()
                if not ok: break
                h,w=frame.shape[:2]
                result=mesh.process(cv2.cvtColor(frame,cv2.COLOR_BGR2RGB))
                if not result.multi_face_landmarks:
                    prev=None
                    motion.append(float("nan"))
                    continue
                detected+=1
                pts=np.array([[p.x*w,p.y*h] for p in result.multi_face_landmarks[0].landmark])
                scale=max(float(np.linalg.norm(pts[33]-pts[263])),1.)
                vec=np.array([np.linalg.norm(pts[i]-pts[j])/scale for i,j in pairs])
                motion.append(float(np.linalg.norm(vec-prev)) if prev is not None else float("nan"))
                prev=vec
    finally:
        cap.release()
    n=len(motion)
    if not n or not detected: raise RuntimeError("No usable face frames")
    smooth=np.full(n,np.nan)
    for i in range(n):
        window=np.asarray(motion[max(0,i-3):i+4])
        good=window[np.isfinite(window)]
        if len(good)>=3: smooth[i]=np.median(good)
    cuts=[0]
    while n-cuts[-1]>150:
        ideal=cuts[-1]+100
        choices=[i for i in range(ideal-25,min(ideal+25,n-50)+1) if np.isfinite(smooth[i])]
        cuts.append(min(choices,key=lambda i:(smooth[i],abs(i-ideal))) if choices else ideal)
    cuts.append(n)
    out={"visual_only":True,"fps":fps,"frames":n,"face_coverage":round(100*detected/n,2),"segments":[{"start_frame":x,"end_frame":y,"start":x/fps,"end":y/fps} for x,y in zip(cuts,cuts[1:])]}
    Path(a.output).write_text(json.dumps(out,indent=2),encoding="utf-8")
    print(json.dumps(out,indent=2))
if __name__=="__main__": main()
