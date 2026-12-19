import React, {useMemo, useState} from "react";
import useStore from "../store/useStore";
import {
  createIncident,
  assignEmergencyVehicle,
  prioritizeIncidents,
  updateIncidentStatus,
  emergencySummary,
  recommendEmergencyRoute
} from "./emergencyEngine";

const initialVehicles = [
  {id:"AMB-001",type:"AMBULANCE",name:"Ambulance 01",status:"AVAILABLE"},
  {id:"AMB-002",type:"AMBULANCE",name:"Ambulance 02",status:"AVAILABLE"},
  {id:"FIRE-001",type:"FIRE_TRUCK",name:"Fire Truck 01",status:"AVAILABLE"},
  {id:"FIRE-002",type:"FIRE_TRUCK",name:"Fire Truck 02",status:"AVAILABLE"}
];

const routes = [
  {name:"Route A",duration:12,congestion:65},
  {name:"Route B",duration:16,congestion:25},
  {name:"Route C",duration:19,congestion:15}
];

const statusOptions = [
  "REPORTED","DISPATCHED","RESPONDING","ON_SCENE","RESOLVED"
];

export default function EmergencyManagement() {
  const vehicles = useStore(s => s.emergencyVehicles);
  const setVehicles = useStore(s => s.setEmergencyVehicles);
  const incidents = useStore(s => s.emergencyIncidents);
  const setIncidents = useStore(s => s.setEmergencyIncidents);
  const [type,setType] = useState("MEDICAL");
  const [location,setLocation] = useState("");
  const [description,setDescription] = useState("");
  const [selected,setSelected] = useState(null);

  const ordered = useMemo(
    () => prioritizeIncidents(incidents),[incidents]
  );

  const summary = emergencySummary(incidents);
  const bestRoutes = recommendEmergencyRoute(routes);

  function reportIncident(e) {
    e.preventDefault();

    if (!location.trim() || !description.trim()) return;

    const incident = createIncident({type,location,description});
    setIncidents(old => [incident,...old]);
    setLocation("");
    setDescription("");
    setSelected(incident.id);
  }

  function dispatch(id) {
    const incident = incidents.find(i=>i.id===id);
    if (!incident || incident.status !== "REPORTED") return;

    const vehicle = assignEmergencyVehicle(incident,vehicles);

    if (!vehicle) {
      alert("No available emergency vehicle.");
      return;
    }

    setVehicles(old => old.map(v =>
      v.id===vehicle.id ? vehicle : v
    ));

    setIncidents(old => old.map(i =>
      i.id===id
        ? {...i,status:"DISPATCHED",assignedVehicle:vehicle.name}
        : i
    ));
  }

  function changeStatus(id,status) {
    setIncidents(old => updateIncidentStatus(old,id,status));

    const incident = incidents.find(i=>i.id===id);
    if (status==="RESOLVED" && incident?.assignedVehicle) {
      setVehicles(old=>old.map(v =>
        v.name===incident.assignedVehicle
          ? {...v,status:"AVAILABLE",incidentId:null}
          : v
      ));
    }
  }

  const panel = {
    background:"#172235",
    border:"1px solid #29384e",
    borderRadius:12,
    padding:16
  };

  const button = {
    background:"#2563eb",
    color:"white",
    border:0,
    padding:"10px 14px",
    borderRadius:8,
    cursor:"pointer"
  };

  return (
    <main style={{
      background:"#0b1220",
      color:"#f8fafc",
      minHeight:"100vh",
      padding:24,
      fontFamily:"Arial,sans-serif",
      boxSizing:"border-box"
    }}>
      <header>
        <div style={{color:"#f87171",fontSize:12,fontWeight:700}}>
          CITYSMART · PHASE 03
        </div>
        <h1 style={{marginBottom:6}}>Emergency Management Center</h1>
        <p style={{color:"#94a3b8"}}>
          Incident reporting, emergency dispatch and response tracking.
        </p>
      </header>

      <section style={{
        display:"grid",
        gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",
        gap:12,
        margin:"24px 0"
      }}>
        <Metric label="Total incidents" value={summary.total}/>
        <Metric label="Active incidents" value={summary.active}/>
        <Metric label="Critical incidents" value={summary.critical}/>
        <Metric label="Resolved incidents" value={summary.resolved}/>
      </section>

      <div style={{
        display:"grid",
        gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,340px),1fr))",
        gap:18
      }}>
        <section style={panel}>
          <h2>Report Emergency</h2>
          <form onSubmit={reportIncident}>
            <label>Incident type</label>
            <select value={type} onChange={e=>setType(e.target.value)}
              style={field}>
              <option value="MEDICAL">Medical emergency</option>
              <option value="FIRE">Fire emergency</option>
              <option value="ACCIDENT">Road accident</option>
              <option value="FLOOD">Flood alert</option>
              <option value="ROAD_BLOCK">Road blockage</option>
            </select>

            <label>Location</label>
            <input required value={location}
              onChange={e=>setLocation(e.target.value)}
              placeholder="Enter incident location" style={field}/>

            <label>Description</label>
            <textarea required value={description}
              onChange={e=>setDescription(e.target.value)}
              placeholder="Describe the emergency"
              style={{...field,minHeight:90}}/>

            <button style={button} type="submit">
              + Report Incident
            </button>
          </form>
        </section>

        <section style={panel}>
          <h2>Emergency Fleet</h2>
          {vehicles.map(v=>(
            <div key={v.id} style={{
              padding:"12px 0",
              borderBottom:"1px solid #334155",
              display:"flex",
              justifyContent:"space-between",
              gap:10
            }}>
              <div>
                <strong>{v.name}</strong>
                <div style={{fontSize:12,color:"#94a3b8"}}>{v.id}</div>
              </div>
              <span style={{
                color:v.status==="AVAILABLE"?"#4ade80":"#fbbf24"
              }}>{v.status}</span>
            </div>
          ))}
        </section>
      </div>

      <section style={{...panel,marginTop:18}}>
        <h2>Incident Command Center</h2>
        {ordered.length===0 &&
          <p style={{color:"#94a3b8"}}>No incidents reported yet.</p>
        }
        {ordered.map(incident=>(
          <article key={incident.id} style={{
            background:"#0f1929",
            borderRadius:10,
            padding:14,
            marginTop:12,
            borderLeft:`4px solid ${incident.priority===1?"#ef4444":"#eab308"}`
          }}>
            <div style={{
              display:"flex",
              justifyContent:"space-between",
              flexWrap:"wrap",
              gap:10
            }}>
              <strong>{incident.type} · {incident.location}</strong>
              <span style={{color:incident.priority===1?"#f87171":"#fbbf24"}}>
                PRIORITY {incident.priority}
              </span>
            </div>

            <p style={{color:"#94a3b8"}}>{incident.description}</p>
            <small>Status: {incident.status}</small>
            {incident.assignedVehicle &&
              <p>Assigned: {incident.assignedVehicle}</p>
            }

            <div style={{
              display:"flex",
              gap:8,
              flexWrap:"wrap",
              marginTop:12
            }}>
              {incident.status==="REPORTED" &&
                <button style={button} onClick={()=>dispatch(incident.id)}>
                  Dispatch vehicle
                </button>
              }
              <select value={incident.status}
                onChange={e=>changeStatus(incident.id,e.target.value)}
                style={{...field,width:"auto",margin:0}}>
                {statusOptions.map(s=><option key={s}>{s}</option>)}
              </select>
            </div>
          </article>
        ))}
      </section>

      <section style={{...panel,marginTop:18}}>
        <h2>Emergency Route Recommendations</h2>
        <p style={{color:"#94a3b8",fontSize:12}}>
          Illustrative route data only; connect a routing provider for real roads.
        </p>
        {bestRoutes.map(r=>(
          <div key={r.name} style={{
            display:"flex",
            justifyContent:"space-between",
            padding:12,
            background:"#0f1929",
            borderRadius:8,
            marginTop:8
          }}>
            <strong>{r.name}</strong>
            <span>{r.duration} min · {r.congestion}% congestion</span>
          </div>
        ))}
      </section>

      <p style={{color:"#64748b",fontSize:12,marginTop:20}}>
        Demonstration dispatch system. Not connected to real emergency services,
        vehicles, traffic signals or emergency communications.
      </p>
    </main>
  );
}

function Metric({label,value}) {
  return (
    <div style={{
      background:"#172235",
      padding:18,
      borderRadius:12,
      border:"1px solid #29384e"
    }}>
      <div style={{fontSize:12,color:"#94a3b8"}}>{label}</div>
      <strong style={{fontSize:28,display:"block",marginTop:8}}>{value}</strong>
    </div>
  );
}

const field = {
  display:"block",
  width:"100%",
  boxSizing:"border-box",
  margin:"8px 0 16px",
  padding:12,
  background:"#0f1929",
  border:"1px solid #475569",
  borderRadius:8,
  color:"white"
};
