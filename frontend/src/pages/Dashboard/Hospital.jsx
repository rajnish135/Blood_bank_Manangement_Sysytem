import React, { useEffect, useState } from 'react'
import Layout from '../../components/shared/Layout/Layout'
import API from '../../services/API';
import moment from 'moment';
import { ProgressBar } from 'react-loader-spinner';
import Modal from '../../components/shared/modal/Modal';

const Hospital = () => {
    const [data, setData] = useState([]);
    const [temp,setTemp] = useState(false);
    const [browse, setBrowse] = useState({ open: false, list: [], search: '' });
    //find donar records
    const getDonars = async () => {
      try {
        const { data } = await API.get("/inventory/hospital-stats");
        if (data?.success) {
          setData(data?.rows);
        }
      } catch (error) {
        console.log(error);
      }finally{
        setTemp(false);
      }
    };
  
    useEffect(() => {
        setTemp(true);
        getDonars();
    }, []);
  
    return (
      <Layout>
          {temp ? (
          <div className="d-flex justify-content-center align-items-center">
            <ProgressBar
              visible={true}
              height="200"
              width="200"
              color="#4fa94d"
              ariaLabel="progress-bar-loading"
              wrapperStyle={{}}
              wrapperClass=""
            />
          </div>
        ) : (
          <div className="container mt-4">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h4 className="m-0">Hospitals</h4>
              <button className="btn btn-outline-primary btn-sm" onClick={async()=>{
                try{
                  const { data } = await API.get('/inventory/all-hospitals');
                  if (data?.success) setBrowse({ open: true, list: data.hospitals || [], search: '' });
                }catch(e){ console.log(e); }
              }}>Browse All Hospitals</button>
            </div>
            <table className="table m-3 border-primary">
            <thead>
              <tr className='table-active'>
                <th scope="col">Hospital Name</th>
                <th scope="col">Address</th>
                <th scope="col">Contact</th>
                <th scope="col">Website</th>
                <th scope="col">Total Blood Requested</th>
                <th scope="col">Last Request Date</th>
                <th scope="col">Total Donated</th>
                <th scope="col">Last Donation Group</th>
                <th scope="col">Last Donation Date</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data?.map((record) => (
                <tr key={record.hospitalId}>
                  <td>{record.name}</td>
                  <td>{record.address}</td>
                  <td>{record.contact}</td>
                  <td>{record.website ? <a href={record.website.startsWith('http') ? record.website : `https://${record.website}`} target="_blank" rel="noreferrer">Website</a> : '-'}</td>
                  <td>{record.totalRequested} ml</td>
                  <td>{record.lastRequestDate ? moment(record.lastRequestDate).format("DD/MM/YYYY hh:mm A") : '-'}</td>
                  <td>{record.totalDonated ? `${record.totalDonated} ml` : '0 ml'}</td>
                  <td>{record.lastDonationGroup || '-'}</td>
                  <td>{record.lastDonationDate ? moment(record.lastDonationDate).format("DD/MM/YYYY hh:mm A") : '-'}</td>
                  <td>
                    <button className="btn btn-sm btn-success me-2" data-bs-toggle="modal" data-bs-target="#staticBackdrop" data-orgid="" onClick={()=>{ window.prefillHospitalEmail = record.email; }}>Donate</button>
                    <button className="btn btn-sm btn-outline-secondary" onClick={async()=>{
                      try{
                        const { data } = await API.get(`/inventory/hospital-donation-history?hospitalId=${record.hospitalId}`);
                        if (data?.success) {
                          window.hospitalHistory = data.records;
                          setBrowse({ open: true, list: [], search: 'HISTORY' });
                        }
                      }catch(e){ console.log(e); }
                    }}>View History</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
        {/* Browse Modal */}
        {browse.open && browse.search !== 'HISTORY' && (
          <div className="modal fade show" style={{display:'block'}} tabIndex="-1">
            <div className="modal-dialog modal-lg">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">Browse Hospitals</h5>
                  <button type="button" className="btn-close" onClick={()=>setBrowse({...browse, open:false})}></button>
                </div>
                <div className="modal-body">
                  <input className="form-control mb-2" placeholder="Search by name/email/city" value={browse.search} onChange={(e)=>setBrowse({...browse, search:e.target.value})} />
                  <table className="table">
                    <thead>
                      <tr className="table-active">
                        <th>Name</th><th>Email</th><th>Phone</th><th>Address</th><th>Website</th><th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {browse.list.filter(h => {
                        const q = (browse.search||'').toLowerCase();
                        return !q || [h.hospitalName,h.email,h.address].some(v=>String(v||'').toLowerCase().includes(q));
                      }).map(h => (
                        <tr key={h._id}>
                          <td>{h.hospitalName || '-'}</td>
                          <td>{h.email || '-'}</td>
                          <td>{h.phone || '-'}</td>
                          <td>{h.address || '-'}</td>
                          <td>{h.website ? <a href={h.website.startsWith('http')?h.website:`https://${h.website}`} target="_blank" rel="noreferrer">Website</a> : '-'}</td>
                          <td>
                            <button className="btn btn-sm btn-primary" onClick={async()=>{
                              try{
                                const res = await API.post('/inventory/connect-hospital', { hospitalId: h._id });
                                if (res?.data?.success) {
                                  setBrowse({...browse, open:false});
                                  setTemp(true); getDonars();
                                }
                              }catch(e){ console.log(e); }
                            }}>Connect</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}
        {browse.open && browse.search === 'HISTORY' && (
          <div className="modal fade show" style={{display:'block'}} tabIndex="-1">
            <div className="modal-dialog">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">Donation Log</h5>
                  <button type="button" className="btn-close" onClick={()=>setBrowse({ open:false, list:[], search:'' })}></button>
                </div>
                <div className="modal-body">
                  <table className="table">
                    <thead>
                      <tr className="table-active">
                        <th>Blood Group</th>
                        <th>Quantity (ml)</th>
                        <th>Date & Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(window.hospitalHistory || []).map((r) => (
                        <tr key={r._id}>
                          <td>{r.bloodGroup}</td>
                          <td>{r.quantity} ml</td>
                          <td>{moment(r.createdAt).format('DD/MM/YYYY hh:mm A')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}
        <Modal />
      </Layout>
  )
}

export default Hospital