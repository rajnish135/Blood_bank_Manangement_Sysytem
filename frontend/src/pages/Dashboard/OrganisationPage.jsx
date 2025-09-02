import React, { useEffect, useState } from "react";
import Layout from "../../components/shared/Layout/Layout";
import Modal from "../../components/shared/modal/Modal";
import { useSelector } from "react-redux";
import API from "../../services/API";
import Spinner from "../../components/shared/Spinner";
import moment from "moment";

const OrganisationPage = () => {
  const { user } = useSelector((state) => state.auth);
  const [data, setData] = useState([]);
  const [temp,setTemp] = useState(false);
  const [search, setSearch] = useState("");
  const [received, setReceived] = useState([]);
  const [summary, setSummary] = useState({ totalFulfilled: 0, avgResponseMs: 0 });

  const getOrg = async () => {
    try {
      if(user?.role === 'donar'){
        const { data } = await API.get("/inventory/all-organisations");
        if (data?.success) setData(data?.organisations);
      }
      if (user?.role === "hospital") {
        const [orgRes, invRes, reqRes] = await Promise.all([
          API.get("/inventory/get-organisation-for-hospital"),
          API.post('/inventory/get-inventory-hospital', { filters: { inventoryType: 'out', hospital: user?._id } }),
          API.get('/requests/hospital'),
        ]);
        if (orgRes?.data?.success) setData(orgRes.data.organisations || []);
        if (invRes?.data?.success) setReceived(invRes.data.inventory || []);
        if (reqRes?.data?.success) setSummary(reqRes.data.summary || { totalFulfilled:0, avgResponseMs:0 });
      }
      if (user?.role === 'organisation') {
        // show the logged-in organisation's own info
        setData([{
          _id: user?._id,
          organisationName: user?.organisationName,
          address: user?.address,
          phone: user?.phone,
          email: user?.email,
          website: user?.website,
        }]);
      }
    } catch (error) { console.log(error); }
    finally{ setTemp(false); }
  };

  useEffect(() => { setTemp(true); getOrg(); }, [user]);

  const isDonor = user?.role === 'donar';
  const isHospital = user?.role === 'hospital';

  const formatMs = (ms) => {
    if (!ms) return '-';
    const minutes = Math.round(ms/60000);
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.round(minutes/60);
    return `${hours} hr`;
  };

  const renderAvailability = (o) => {
    const availability = o.availability || {};
    const needed = new Set(o.neededBloodGroups || []);
    const entries = Object.entries(availability);
    // show only few badges for clarity
    return (
      <div className="d-flex flex-wrap gap-1">
        {entries.map(([g,val]) => {
          const isNeeded = needed.has(g);
          const cls = isNeeded ? 'bg-danger' : 'bg-success';
          return <span key={g} className={`badge ${cls}`}>{g}: {val} ml</span>;
        })}
      </div>
    );
  };

  return (
    <Layout>
      {temp ? (
        <div className="d-flex justify-content-center align-items-center"><Spinner size={80} /></div>
      ) : (
        <div className="container mt-4">
          {isHospital && (
            <div className="row g-3 mb-3">
              <div className="col-md-3"><div className="card h-100"><div className="card-body"><div className="text-muted">Total Fulfilled Requests</div><div className="fs-4 fw-bold">{summary.totalFulfilled || 0}</div></div></div></div>
              <div className="col-md-3"><div className="card h-100"><div className="card-body"><div className="text-muted">Avg Response Time</div><div className="fs-5 fw-bold">{formatMs(summary.avgResponseMs)}</div></div></div></div>
              <div className="col-md-6 d-flex align-items-center justify-content-end">
                <input className="form-control w-50" placeholder="Search by name/address" value={search} onChange={(e)=>setSearch(e.target.value)} />
                <button className="btn btn-outline-primary ms-2" onClick={async()=>{
                  try{
                    const res = await API.get('/inventory/all-organisations');
                    if (res?.data?.success) {
                      // simple list popup
                      alert((res.data.organisations||[]).map(o=>`${o.organisationName||o.email}`).join('\n') || 'No organisations');
                    }
                  }catch(e){ console.log(e); }
                }}>Browse Organisations</button>
              </div>
            </div>
          )}
          <table className="table">
            <thead>
              <tr className="table-active">
                <th scope="col">Organisation Name</th>
                <th scope="col">Address</th>
                <th scope="col">Contact</th>
                {isDonor && <th scope="col">Available / In-demand</th>}
                {isDonor && <th scope="col">Actions</th>}
                {isHospital && <th scope="col">Total Supplied</th>}
                {isHospital && <th scope="col">Last Supply Date</th>}
                {isHospital && <th scope="col">Pending Requests</th>}
                <th scope="col">Website</th>
                {isHospital && <th scope="col">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {data?.filter(o => {
                const q = (search||'').toLowerCase();
                return !q || [o.organisationName,o.address,o.email].some(v=>String(v||'').toLowerCase().includes(q));
              }).map((o) => {
                const orgId = o._id;
                const supplied = received.filter(i=> String(i.organisation)===String(orgId));
                const totalSupplied = supplied.reduce((s,i)=> s + (i.quantity||0), 0);
                const lastSupply = supplied.reduce((max,i)=> (!max || new Date(i.createdAt)>new Date(max)) ? i.createdAt : max, null);
                return (
                <tr key={o._id}>
                  <td>{o.organisationName || '-'}</td>
                  <td>{o.address || '-'}</td>
                  <td>{o.phone || o.email || '-'}</td>
                  {isDonor && (
                    <td>{renderAvailability(o)}</td>
                  )}
                  {isDonor && (
                    <td>
                      <button className="btn btn-sm btn-success" data-bs-toggle="modal" data-bs-target="#staticBackdrop" data-orgid={o._id}>Donate</button>
                    </td>
                  )}
                  {isHospital && (<>
                    <td>{totalSupplied} ml</td>
                    <td>{lastSupply ? moment(lastSupply).format('DD/MM/YYYY hh:mm A') : '-'}</td>
                    <td>-</td>
                  </>)}
                  <td>{o.website ? (<a href={o.website.startsWith('http') ? o.website : `https://${o.website}`} target="_blank" rel="noreferrer">Website</a>) : ('-')}</td>
                  {isHospital && (
                    <td>
                      <button className="btn btn-sm btn-primary me-2" onClick={()=>{
                        const group = prompt('Enter blood group (e.g., O+, A-)');
                        const qty = Number(prompt('Enter quantity (ml)')||0);
                        if (!group || !qty) return; 
                        API.post('/requests', { organisationId: orgId, bloodGroup: group, quantity: qty })
                          .then(r=>{ if(r?.data?.success){ alert('Request sent'); }})
                          .catch(()=>alert('Failed to send'));
                      }}>Request</button>
                      <a className="btn btn-sm btn-outline-secondary me-2" href={`mailto:${o.email}`}>Contact</a>
                    </td>
                  )}
                </tr>
              );})}
            </tbody>
          </table>
          {isDonor && (
            <div className="mt-3">
              <h5>Upcoming Donation Camps</h5>
              <div className="text-muted">Coming soon</div>
            </div>
          )}
        </div>
      )}
      {isDonor && <Modal />}
    </Layout>
  );
};

export default OrganisationPage;