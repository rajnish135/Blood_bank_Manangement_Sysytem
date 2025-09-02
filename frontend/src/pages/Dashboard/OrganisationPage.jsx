import React, { useEffect, useState } from "react";
import Layout from "../../components/shared/Layout/Layout";
import Modal from "../../components/shared/modal/Modal";
import { useSelector } from "react-redux";
import API from "../../services/API";
import { ProgressBar } from "react-loader-spinner";

const OrganisationPage = () => {
  const { user } = useSelector((state) => state.auth);
  const [data, setData] = useState([]);
  const [temp,setTemp] = useState(false);

  const getOrg = async () => {
    try {
      if(user?.role === 'donar'){
        const { data } = await API.get("/inventory/all-organisations");
        if (data?.success) setData(data?.organisations);
      }
      if (user?.role === "hospital") {
        const { data } = await API.get("/inventory/get-organisation-for-hospital");
        if (data?.success) setData(data?.organisations);
      }
    } catch (error) { console.log(error); }
    finally{ setTemp(false); }
  };

  useEffect(() => { setTemp(true); getOrg(); }, [user]);

  const isDonor = user?.role === 'donar';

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
        <div className="d-flex justify-content-center align-items-center">
          <ProgressBar visible={true} height="200" width="200" color="#4fa94d" ariaLabel="progress-bar-loading" />
        </div>
      ) : (
        <div className="container mt-4">
          <table className="table">
            <thead>
              <tr className="table-active">
                <th scope="col">Organisation Name</th>
                <th scope="col">Address</th>
                <th scope="col">Contact</th>
                {isDonor && <th scope="col">Available / In-demand</th>}
                {isDonor && <th scope="col">Actions</th>}
                <th scope="col">Website</th>
              </tr>
            </thead>
            <tbody>
              {data?.map((o) => (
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
                  <td>
                    {o.website ? (
                      <a href={o.website.startsWith('http') ? o.website : `https://${o.website}`} target="_blank" rel="noreferrer">Website</a>
                    ) : ('-')}
                  </td>
                </tr>
              ))}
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