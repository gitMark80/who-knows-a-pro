import { activeRegions, regions, slug, trades, type RegionSlug } from './catalog';
import { isExcludedWebsite } from './excluded-businesses';
import { expandedProviders } from './expanded-directory';
import { newCategoryProviders } from './new-category-providers';
import originalVerifiedProvidersData from './verified-active-providers.json';
import verifiedExpansionData from './verified-expansion-2026-09-28.json';
import verifiedCoverageData from './verified-coverage-2026-09-28.json';
import verifiedFill1000wData from './verified-coverage-2026-11-03-fill1000w.json';
import verifiedFill1000w2Data from './verified-coverage-2026-11-03-fill1000w2.json';
import verifiedFill1000xData from './verified-coverage-2026-11-04-fill1000x.json';
import verifiedFill1000yData from './verified-coverage-2026-11-04-fill1000y.json';
import verifiedFill1000y2Data from './verified-coverage-2026-11-04-fill1000y2.json';
import verifiedFill1000zData from './verified-coverage-2026-11-04-fill1000z.json';
import verifiedFill1000aaData from './verified-coverage-2026-11-04-fill1000aa.json';
import verifiedFill1000abData from './verified-coverage-2026-11-04-fill1000ab.json';
import verifiedFill1000acData from './verified-coverage-2026-11-05-fill1000ac.json';
import verifiedFill1000ac2Data from './verified-coverage-2026-11-05-fill1000ac2.json';
import verifiedFill1000adData from './verified-coverage-2026-11-05-fill1000ad.json';
import verifiedFill500aeData from './verified-coverage-2026-11-05-fill500ae.json';
import verifiedFill500afData from './verified-coverage-2026-11-05-fill500af.json';
import verifiedFill1000agData from './verified-coverage-2026-11-05-fill1000ag.json';
import verifiedFill500agData from './verified-coverage-2026-11-05-fill500ag.json';
import verifiedFill500ahData from './verified-coverage-2026-11-05-fill500ah.json';
import verifiedFill1000ahData from './verified-coverage-2026-11-05-fill1000ah.json';
import verifiedFill1000aiData from './verified-coverage-2026-11-06-fill1000ai.json';
import verifiedFill1000ajData from './verified-coverage-2026-11-06-fill1000aj.json';
import verifiedFill1000akData from './verified-coverage-2026-11-06-fill1000ak.json';
import verifiedFill1000alData from './verified-coverage-2026-11-06-fill1000al.json';
import verifiedFill1000amData from './verified-coverage-2026-11-06-fill1000am.json';
import verifiedFill1000anData from './verified-coverage-2026-11-06-fill1000an.json';
import verifiedFill1000aoData from './verified-coverage-2026-11-06-fill1000ao.json';
import verifiedFill1000apData from './verified-coverage-2026-11-06-fill1000ap.json';
import verifiedFill1000aqData from './verified-coverage-2026-11-06-fill1000aq.json';
import verifiedFill1000arData from './verified-coverage-2026-11-07-fill1000ar.json';
import verifiedFill1000asData from './verified-coverage-2026-11-07-fill1000as.json';
import verifiedFill1000atData from './verified-coverage-2026-11-07-fill1000at.json';
import verifiedFill1000auData from './verified-coverage-2026-11-07-fill1000au.json';
import verifiedFill1000avData from './verified-coverage-2026-11-08-fill1000av.json';
import verifiedFill1000awData from './verified-coverage-2026-11-08-fill1000aw.json';
import verifiedFill1000axData from './verified-coverage-2026-11-08-fill1000ax.json';
import verifiedFill1000ayData from './verified-coverage-2026-11-08-fill1000ay.json';
import verifiedFill1000azData from './verified-coverage-2026-11-09-fill1000az.json';
import verifiedFill1000baData from './verified-coverage-2026-11-09-fill1000ba.json';
import verifiedFill1000bbData from './verified-coverage-2026-11-09-fill1000bb.json';
import verifiedFill1000bcData from './verified-coverage-2026-11-09-fill1000bc.json';
import verifiedFill1000bdData from './verified-coverage-2026-11-10-fill1000bd.json';
import verifiedFill1000beData from './verified-coverage-2026-11-10-fill1000be.json';
import verifiedFill1000bfData from './verified-coverage-2026-11-10-fill1000bf.json';
import verifiedFill1000bgData from './verified-coverage-2026-11-11-fill1000bg.json';
import verifiedFill1000bhData from './verified-coverage-2026-11-11-fill1000bh.json';
import verifiedFill1000biData from './verified-coverage-2026-11-11-fill1000bi.json';
import verifiedFill1000bjData from './verified-coverage-2026-11-11-fill1000bj.json';
import verifiedFill1000bkData from './verified-coverage-2026-11-12-fill1000bk.json';
import verifiedFill1000blData from './verified-coverage-2026-11-12-fill1000bl.json';
import verifiedFill1000bmData from './verified-coverage-2026-11-12-fill1000bm.json';
import verifiedFill1000bnData from './verified-coverage-2026-11-13-fill1000bn.json';
import verifiedFill1000boData from './verified-coverage-2026-11-13-fill1000bo.json';
import verifiedFill1000bpData from './verified-coverage-2026-11-13-fill1000bp.json';
import verifiedFill1000bqData from './verified-coverage-2026-11-13-fill1000bq.json';
import verifiedFill1000brData from './verified-coverage-2026-11-14-fill1000br.json';
import verifiedFill1000bsData from './verified-coverage-2026-11-14-fill1000bs.json';
import verifiedFill1000btData from './verified-coverage-2026-11-14-fill1000bt.json';
import verifiedFill1000buData from './verified-coverage-2026-11-14-fill1000bu.json';
import verifiedFill1000bvData from './verified-coverage-2026-11-14-fill1000bv.json';
import verifiedFill1000bwData from './verified-coverage-2026-11-15-fill1000bw.json';
import verifiedFill1000bxData from './verified-coverage-2026-11-15-fill1000bx.json';
import verifiedFill1000byData from './verified-coverage-2026-11-15-fill1000by.json';
import verifiedFill1000bzData from './verified-coverage-2026-11-15-fill1000bz.json';
import verifiedFill1000caData from './verified-coverage-2026-11-16-fill1000ca.json';
import verifiedFill1000cbData from './verified-coverage-2026-11-16-fill1000cb.json';
import verifiedFill1000ccData from './verified-coverage-2026-11-16-fill1000cc.json';
import verifiedFill1000cdData from './verified-coverage-2026-11-17-fill1000cd.json';
import verifiedFill1000ceData from './verified-coverage-2026-11-17-fill1000ce.json';
import verifiedFill1000cfData from './verified-coverage-2026-11-17-fill1000cf.json';
import verifiedFill1000cgData from './verified-coverage-2026-11-17-fill1000cg.json';
import verifiedFill1000chData from './verified-coverage-2026-11-18-fill1000ch.json';
import verifiedFill1000ciData from './verified-coverage-2026-11-18-fill1000ci.json';
import verifiedFill1000cjData from './verified-coverage-2026-11-18-fill1000cj.json';
import verifiedFill1000ckData from './verified-coverage-2026-11-18-fill1000ck.json';
import verifiedFill1000clData from './verified-coverage-2026-11-19-fill1000cl.json';
import verifiedFill1000cmData from './verified-coverage-2026-11-19-fill1000cm.json';
import verifiedFill1000cnData from './verified-coverage-2026-11-19-fill1000cn.json';
import verifiedFill1000coData from './verified-coverage-2026-11-19-fill1000co.json';
import verifiedFill1000cpData from './verified-coverage-2026-11-20-fill1000cp.json';
import verifiedFill1000cqData from './verified-coverage-2026-11-20-fill1000cq.json';
import verifiedFill1000crData from './verified-coverage-2026-11-20-fill1000cr.json';
import verifiedFill1000csData from './verified-coverage-2026-11-20-fill1000cs.json';
import verifiedFill1000ctData from './verified-coverage-2026-11-21-fill1000ct.json';
import verifiedFill1000cuData from './verified-coverage-2026-11-21-fill1000cu.json';
import verifiedFill1000cvData from './verified-coverage-2026-11-21-fill1000cv.json';
import verifiedFill1000cwData from './verified-coverage-2026-11-21-fill1000cw.json';
import verifiedFill1000cxData from './verified-coverage-2026-11-22-fill1000cx.json';
import verifiedFill1000cyData from './verified-coverage-2026-11-22-fill1000cy.json';
import verifiedFill1000czData from './verified-coverage-2026-11-22-fill1000cz.json';
import verifiedFill1000daData from './verified-coverage-2026-11-22-fill1000da.json';
import verifiedFill1000dbData from './verified-coverage-2026-11-23-fill1000db.json';
import verifiedFill1000dcData from './verified-coverage-2026-11-23-fill1000dc.json';
import verifiedFill1000ddData from './verified-coverage-2026-11-23-fill1000dd.json';
import verifiedFill1000deData from './verified-coverage-2026-11-24-fill1000de.json';
import verifiedFill1000eoData from './verified-coverage-2026-12-03-fill1000eo.json';
import verifiedFill1000epData from './verified-coverage-2026-12-03-fill1000ep.json';
import verifiedFill1000goData from './verified-coverage-2026-12-15-fill1000go.json';
import verifiedFill1000gpData from './verified-coverage-2026-12-15-fill1000gp.json';
import verifiedFill1000gqData from './verified-coverage-2026-12-15-fill1000gq.json';
import verifiedFill1000grData from './verified-coverage-2026-12-16-fill1000gr.json';
import verifiedFill1000gsData from './verified-coverage-2026-12-16-fill1000gs.json';
import verifiedFill1000gtData from './verified-coverage-2026-12-16-fill1000gt.json';
import verifiedFill1000guData from './verified-coverage-2026-12-16-fill1000gu.json';
import verifiedFill1000ioData from './verified-coverage-2026-12-28-fill1000io.json';
import verifiedFill1000ipData from './verified-coverage-2026-12-28-fill1000ip.json';
import verifiedFill1000iqData from './verified-coverage-2026-12-28-fill1000iq.json';
import verifiedFill1000jiData from './verified-coverage-2027-01-02-fill1000ji.json';
import verifiedFill1000jhData from './verified-coverage-2027-01-02-fill1000jh.json';
import verifiedFill1000jgData from './verified-coverage-2027-01-01-fill1000jg.json';
import verifiedFill1000jfData from './verified-coverage-2027-01-01-fill1000jf.json';
import verifiedFill1000jeData from './verified-coverage-2027-01-01-fill1000je.json';
import verifiedFill1000jdData from './verified-coverage-2027-01-01-fill1000jd.json';
import verifiedFill1000jcData from './verified-coverage-2026-12-31-fill1000jc.json';
import verifiedFill1000jbData from './verified-coverage-2026-12-31-fill1000jb.json';
import verifiedFill1000jaData from './verified-coverage-2026-12-31-fill1000ja.json';
import verifiedFill1000izData from './verified-coverage-2026-12-31-fill1000iz.json';
import verifiedFill1000iyData from './verified-coverage-2026-12-30-fill1000iy.json';
import verifiedFill1000ixData from './verified-coverage-2026-12-30-fill1000ix.json';
import verifiedFill1000iwData from './verified-coverage-2026-12-30-fill1000iw.json';
import verifiedFill1000ivData from './verified-coverage-2026-12-30-fill1000iv.json';
import verifiedFill1000iuData from './verified-coverage-2026-12-29-fill1000iu.json';
import verifiedFill1000itData from './verified-coverage-2026-12-29-fill1000it.json';
import verifiedFill1000isData from './verified-coverage-2026-12-29-fill1000is.json';
import verifiedFill1000irData from './verified-coverage-2026-12-29-fill1000ir.json';
import verifiedFill1000inData from './verified-coverage-2026-12-28-fill1000in.json';
import verifiedFill1000imData from './verified-coverage-2026-12-27-fill1000im.json';
import verifiedFill1000ilData from './verified-coverage-2026-12-27-fill1000il.json';
import verifiedFill1000ikData from './verified-coverage-2026-12-27-fill1000ik.json';
import verifiedFill1000ijData from './verified-coverage-2026-12-27-fill1000ij.json';
import verifiedFill1000iiData from './verified-coverage-2026-12-26-fill1000ii.json';
import verifiedFill1000ihData from './verified-coverage-2026-12-26-fill1000ih.json';
import verifiedFill1000igData from './verified-coverage-2026-12-26-fill1000ig.json';
import verifiedFill1000ifData from './verified-coverage-2026-12-26-fill1000if.json';
import verifiedFill1000ieData from './verified-coverage-2026-12-25-fill1000ie.json';
import verifiedFill1000idData from './verified-coverage-2026-12-25-fill1000id.json';
import verifiedFill1000icData from './verified-coverage-2026-12-25-fill1000ic.json';
import verifiedFill1000ibData from './verified-coverage-2026-12-25-fill1000ib.json';
import verifiedFill1000iaData from './verified-coverage-2026-12-24-fill1000ia.json';
import verifiedFill1000hzData from './verified-coverage-2026-12-24-fill1000hz.json';
import verifiedFill1000hyData from './verified-coverage-2026-12-24-fill1000hy.json';
import verifiedFill1000hxData from './verified-coverage-2026-12-24-fill1000hx.json';
import verifiedFill1000hwData from './verified-coverage-2026-12-23-fill1000hw.json';
import verifiedFill1000hvData from './verified-coverage-2026-12-23-fill1000hv.json';
import verifiedFill1000huData from './verified-coverage-2026-12-23-fill1000hu.json';
import verifiedFill1000htData from './verified-coverage-2026-12-23-fill1000ht.json';
import verifiedFill1000hsData from './verified-coverage-2026-12-22-fill1000hs.json';
import verifiedFill1000hrData from './verified-coverage-2026-12-22-fill1000hr.json';
import verifiedFill1000hqData from './verified-coverage-2026-12-22-fill1000hq.json';
import verifiedFill1000hpData from './verified-coverage-2026-12-22-fill1000hp.json';
import verifiedFill1000hoData from './verified-coverage-2026-12-21-fill1000ho.json';
import verifiedFill1000hnData from './verified-coverage-2026-12-21-fill1000hn.json';
import verifiedFill1000hmData from './verified-coverage-2026-12-21-fill1000hm.json';
import verifiedFill1000hlData from './verified-coverage-2026-12-21-fill1000hl.json';
import verifiedFill1000hkData from './verified-coverage-2026-12-20-fill1000hk.json';
import verifiedFill1000hjData from './verified-coverage-2026-12-20-fill1000hj.json';
import verifiedFill1000hiData from './verified-coverage-2026-12-20-fill1000hi.json';
import verifiedFill1000hhData from './verified-coverage-2026-12-20-fill1000hh.json';
import verifiedFill1000hgData from './verified-coverage-2026-12-19-fill1000hg.json';
import verifiedFill1000hfData from './verified-coverage-2026-12-19-fill1000hf.json';
import verifiedFill1000heData from './verified-coverage-2026-12-19-fill1000he.json';
import verifiedFill1000hdData from './verified-coverage-2026-12-19-fill1000hd.json';
import verifiedFill1000hcData from './verified-coverage-2026-12-18-fill1000hc.json';
import verifiedFill1000hbData from './verified-coverage-2026-12-18-fill1000hb.json';
import verifiedFill1000haData from './verified-coverage-2026-12-18-fill1000ha.json';
import verifiedFill1000gzData from './verified-coverage-2026-12-18-fill1000gz.json';
import verifiedFill1000gyData from './verified-coverage-2026-12-17-fill1000gy.json';
import verifiedFill1000gxData from './verified-coverage-2026-12-17-fill1000gx.json';
import verifiedFill1000gwData from './verified-coverage-2026-12-17-fill1000gw.json';
import verifiedFill1000gvData from './verified-coverage-2026-12-17-fill1000gv.json';
import verifiedFill1000gnData from './verified-coverage-2026-12-15-fill1000gn.json';
import verifiedFill1000gmData from './verified-coverage-2026-12-14-fill1000gm.json';
import verifiedFill1000glData from './verified-coverage-2026-12-14-fill1000gl.json';
import verifiedFill1000gkData from './verified-coverage-2026-12-14-fill1000gk.json';
import verifiedFill1000gjData from './verified-coverage-2026-12-14-fill1000gj.json';
import verifiedFill1000giData from './verified-coverage-2026-12-13-fill1000gi.json';
import verifiedFill1000ghData from './verified-coverage-2026-12-13-fill1000gh.json';
import verifiedFill1000ggData from './verified-coverage-2026-12-13-fill1000gg.json';
import verifiedFill1000gfData from './verified-coverage-2026-12-13-fill1000gf.json';
import verifiedFill1000geData from './verified-coverage-2026-12-12-fill1000ge.json';
import verifiedFill1000gdData from './verified-coverage-2026-12-12-fill1000gd.json';
import verifiedFill1000gcData from './verified-coverage-2026-12-12-fill1000gc.json';
import verifiedFill1000gbData from './verified-coverage-2026-12-12-fill1000gb.json';
import verifiedFill1000gaData from './verified-coverage-2026-12-12-fill1000ga.json';
import verifiedFill1000fzData from './verified-coverage-2026-12-12-fill1000fz.json';
import verifiedFill1000fyData from './verified-coverage-2026-12-11-fill1000fy.json';
import verifiedFill1000fxData from './verified-coverage-2026-12-11-fill1000fx.json';
import verifiedFill1000fwData from './verified-coverage-2026-12-11-fill1000fw.json';
import verifiedFill1000fvData from './verified-coverage-2026-12-11-fill1000fv.json';
import verifiedFill1000fuData from './verified-coverage-2026-12-10-fill1000fu.json';
import verifiedFill1000ftData from './verified-coverage-2026-12-10-fill1000ft.json';
import verifiedFill1000fsData from './verified-coverage-2026-12-10-fill1000fs.json';
import verifiedFill1000frData from './verified-coverage-2026-12-10-fill1000fr.json';
import verifiedFill1000fqData from './verified-coverage-2026-12-10-fill1000fq.json';
import verifiedFill1000fpData from './verified-coverage-2026-12-09-fill1000fp.json';
import verifiedFill1000foData from './verified-coverage-2026-12-09-fill1000fo.json';
import verifiedFill1000fnData from './verified-coverage-2026-12-09-fill1000fn.json';
import verifiedFill1000fmData from './verified-coverage-2026-12-09-fill1000fm.json';
import verifiedFill1000flData from './verified-coverage-2026-12-08-fill1000fl.json';
import verifiedFill1000fkData from './verified-coverage-2026-12-08-fill1000fk.json';
import verifiedFill1000fjData from './verified-coverage-2026-12-08-fill1000fj.json';
import verifiedFill1000fiData from './verified-coverage-2026-12-08-fill1000fi.json';
import verifiedFill1000fhData from './verified-coverage-2026-12-07-fill1000fh.json';
import verifiedFill1000fgData from './verified-coverage-2026-12-07-fill1000fg.json';
import verifiedFill1000ffData from './verified-coverage-2026-12-07-fill1000ff.json';
import verifiedFill1000feData from './verified-coverage-2026-12-07-fill1000fe.json';
import verifiedFill1000fdData from './verified-coverage-2026-12-06-fill1000fd.json';
import verifiedFill1000fcData from './verified-coverage-2026-12-06-fill1000fc.json';
import verifiedFill1000fbData from './verified-coverage-2026-12-06-fill1000fb.json';
import verifiedFill1000faData from './verified-coverage-2026-12-06-fill1000fa.json';
import verifiedFill1000ezData from './verified-coverage-2026-12-05-fill1000ez.json';
import verifiedFill1000eyData from './verified-coverage-2026-12-05-fill1000ey.json';
import verifiedFill1000exData from './verified-coverage-2026-12-05-fill1000ex.json';
import verifiedFill1000ewData from './verified-coverage-2026-12-05-fill1000ew.json';
import verifiedFill1000evData from './verified-coverage-2026-12-04-fill1000ev.json';
import verifiedFill1000euData from './verified-coverage-2026-12-04-fill1000eu.json';
import verifiedFill1000etData from './verified-coverage-2026-12-04-fill1000et.json';
import verifiedFill1000esData from './verified-coverage-2026-12-04-fill1000es.json';
import verifiedFill1000erData from './verified-coverage-2026-12-04-fill1000er.json';
import verifiedFill1000eqData from './verified-coverage-2026-12-03-fill1000eq.json';
import verifiedFill1000enData from './verified-coverage-2026-12-03-fill1000en.json';
import verifiedFill1000emData from './verified-coverage-2026-12-02-fill1000em.json';
import verifiedFill1000elData from './verified-coverage-2026-12-02-fill1000el.json';
import verifiedFill1000ekData from './verified-coverage-2026-12-02-fill1000ek.json';
import verifiedFill1000ejData from './verified-coverage-2026-12-02-fill1000ej.json';
import verifiedFill1000eiData from './verified-coverage-2026-12-01-fill1000ei.json';
import verifiedFill1000ehData from './verified-coverage-2026-12-01-fill1000eh.json';
import verifiedFill1000egData from './verified-coverage-2026-12-01-fill1000eg.json';
import verifiedFill1000efData from './verified-coverage-2026-12-01-fill1000ef.json';
import verifiedFill1000eeData from './verified-coverage-2026-11-30-fill1000ee.json';
import verifiedFill1000edData from './verified-coverage-2026-11-30-fill1000ed.json';
import verifiedFill1000ecData from './verified-coverage-2026-11-30-fill1000ec.json';
import verifiedFill1000ebData from './verified-coverage-2026-11-30-fill1000eb.json';
import verifiedFill1000eaData from './verified-coverage-2026-11-29-fill1000ea.json';
import verifiedFill1000dzData from './verified-coverage-2026-11-29-fill1000dz.json';
import verifiedFill1000dyData from './verified-coverage-2026-11-29-fill1000dy.json';
import verifiedFill1000dxData from './verified-coverage-2026-11-29-fill1000dx.json';
import verifiedFill1000dwData from './verified-coverage-2026-11-28-fill1000dw.json';
import verifiedFill1000dvData from './verified-coverage-2026-11-28-fill1000dv.json';
import verifiedFill1000duData from './verified-coverage-2026-11-28-fill1000du.json';
import verifiedFill1000dtData from './verified-coverage-2026-11-28-fill1000dt.json';
import verifiedFill1000dsData from './verified-coverage-2026-11-27-fill1000ds.json';
import verifiedFill1000drData from './verified-coverage-2026-11-27-fill1000dr.json';
import verifiedFill1000dqData from './verified-coverage-2026-11-27-fill1000dq.json';
import verifiedFill1000dpData from './verified-coverage-2026-11-27-fill1000dp.json';
import verifiedFill1000doData from './verified-coverage-2026-11-26-fill1000do.json';
import verifiedFill1000dnData from './verified-coverage-2026-11-26-fill1000dn.json';
import verifiedFill1000dmData from './verified-coverage-2026-11-26-fill1000dm.json';
import verifiedFill1000dlData from './verified-coverage-2026-11-26-fill1000dl.json';
import verifiedFill1000dkData from './verified-coverage-2026-11-25-fill1000dk.json';
import verifiedFill1000djData from './verified-coverage-2026-11-25-fill1000dj.json';
import verifiedFill1000diData from './verified-coverage-2026-11-25-fill1000di.json';
import verifiedFill1000dhData from './verified-coverage-2026-11-25-fill1000dh.json';
import verifiedFill1000dgData from './verified-coverage-2026-11-24-fill1000dg.json';
import verifiedFill1000dfData from './verified-coverage-2026-11-24-fill1000df.json';
import businessEmailEvidenceData from './business-email-evidence.json';
import { DIRECTORY_SOURCE, DIRECTORY_VERIFIED_AT } from './directory-config';

type TradeSlug = (typeof trades)[number]['slug'];
type Cluster = 'pensacola' | 'alabama' | 'tampa' | 'atlanta';
type Provider = { name: string; website: string; seedKey?: string };
type VerifiedProvider = Provider & { regions: readonly RegionSlug[]; trades: readonly TradeSlug[]; summary?: string; sourceUrl?: string; sourceVerifiedAt?: string };
const verifiedActiveProvidersData = [...verifiedFill1000bgData, ...verifiedFill1000bfData, ...verifiedFill1000beData, ...verifiedFill1000bdData, ...verifiedFill1000bcData, ...verifiedFill1000bbData, ...verifiedFill1000baData, ...verifiedFill1000azData, ...verifiedFill1000ayData, ...verifiedFill1000axData, ...originalVerifiedProvidersData, ...verifiedExpansionData, ...verifiedCoverageData, ...verifiedFill1000wData, ...verifiedFill1000w2Data, ...verifiedFill1000xData, ...verifiedFill1000yData, ...verifiedFill1000y2Data, ...verifiedFill1000zData, ...verifiedFill1000aaData, ...verifiedFill1000abData, ...verifiedFill1000acData, ...verifiedFill1000ac2Data, ...verifiedFill1000adData, ...verifiedFill500aeData, ...verifiedFill500afData, ...verifiedFill1000agData, ...verifiedFill500agData, ...verifiedFill500ahData, ...verifiedFill1000ahData, ...verifiedFill1000aiData, ...verifiedFill1000ajData, ...verifiedFill1000akData, ...verifiedFill1000alData, ...verifiedFill1000amData, ...verifiedFill1000anData, ...verifiedFill1000aoData, ...verifiedFill1000apData, ...verifiedFill1000aqData, ...verifiedFill1000arData, ...verifiedFill1000asData, ...verifiedFill1000atData, ...verifiedFill1000auData, ...verifiedFill1000avData, ...verifiedFill1000awData];
const allVerifiedActiveProvidersData = [...verifiedFill1000bhData, ...verifiedActiveProvidersData];
const latestVerifiedActiveProvidersData = [...verifiedFill1000biData, ...allVerifiedActiveProvidersData];
const currentVerifiedActiveProvidersData = [...verifiedFill1000jiData, ...verifiedFill1000jhData, ...verifiedFill1000jgData, ...verifiedFill1000jfData, ...verifiedFill1000jeData, ...verifiedFill1000jdData, ...verifiedFill1000jcData, ...verifiedFill1000jbData, ...verifiedFill1000jaData, ...verifiedFill1000izData, ...verifiedFill1000iyData, ...verifiedFill1000ixData, ...verifiedFill1000iwData, ...verifiedFill1000ivData, ...verifiedFill1000iuData, ...verifiedFill1000itData, ...verifiedFill1000isData, ...verifiedFill1000irData, ...verifiedFill1000iqData, ...verifiedFill1000ipData, ...verifiedFill1000ioData, ...verifiedFill1000inData, ...verifiedFill1000imData, ...verifiedFill1000ilData, ...verifiedFill1000ikData, ...verifiedFill1000ijData, ...verifiedFill1000iiData, ...verifiedFill1000ihData, ...verifiedFill1000igData, ...verifiedFill1000ifData, ...verifiedFill1000ieData, ...verifiedFill1000idData, ...verifiedFill1000icData, ...verifiedFill1000ibData, ...verifiedFill1000iaData, ...verifiedFill1000hzData, ...verifiedFill1000hyData, ...verifiedFill1000hxData, ...verifiedFill1000hwData, ...verifiedFill1000hvData, ...verifiedFill1000huData, ...verifiedFill1000htData, ...verifiedFill1000hsData, ...verifiedFill1000hrData, ...verifiedFill1000hqData, ...verifiedFill1000hpData, ...verifiedFill1000hoData, ...verifiedFill1000hnData, ...verifiedFill1000hmData, ...verifiedFill1000hlData, ...verifiedFill1000hkData, ...verifiedFill1000hjData, ...verifiedFill1000hiData, ...verifiedFill1000hhData, ...verifiedFill1000hgData, ...verifiedFill1000hfData, ...verifiedFill1000heData, ...verifiedFill1000hdData, ...verifiedFill1000hcData, ...verifiedFill1000hbData, ...verifiedFill1000haData, ...verifiedFill1000gzData, ...verifiedFill1000gyData, ...verifiedFill1000gxData, ...verifiedFill1000gwData, ...verifiedFill1000gvData, ...verifiedFill1000guData, ...verifiedFill1000gtData, ...verifiedFill1000gsData, ...verifiedFill1000grData, ...verifiedFill1000gqData, ...verifiedFill1000gpData, ...verifiedFill1000goData, ...verifiedFill1000gnData, ...verifiedFill1000gmData, ...verifiedFill1000glData, ...verifiedFill1000gkData, ...verifiedFill1000gjData, ...verifiedFill1000giData, ...verifiedFill1000ghData, ...verifiedFill1000ggData, ...verifiedFill1000gfData, ...verifiedFill1000geData, ...verifiedFill1000gdData, ...verifiedFill1000gcData, ...verifiedFill1000gbData, ...verifiedFill1000gaData, ...verifiedFill1000fzData, ...verifiedFill1000fyData, ...verifiedFill1000fxData, ...verifiedFill1000fwData, ...verifiedFill1000fvData, ...verifiedFill1000fuData, ...verifiedFill1000ftData, ...verifiedFill1000fsData, ...verifiedFill1000frData, ...verifiedFill1000fqData, ...verifiedFill1000fpData, ...verifiedFill1000foData, ...verifiedFill1000fnData, ...verifiedFill1000fmData, ...verifiedFill1000flData, ...verifiedFill1000fkData, ...verifiedFill1000fjData, ...verifiedFill1000fiData, ...verifiedFill1000fhData, ...verifiedFill1000fgData, ...verifiedFill1000ffData, ...verifiedFill1000feData, ...verifiedFill1000fdData, ...verifiedFill1000fcData, ...verifiedFill1000fbData, ...verifiedFill1000faData, ...verifiedFill1000ezData, ...verifiedFill1000eyData, ...verifiedFill1000exData, ...verifiedFill1000ewData, ...verifiedFill1000evData, ...verifiedFill1000euData, ...verifiedFill1000etData, ...verifiedFill1000esData, ...verifiedFill1000erData, ...verifiedFill1000eqData, ...verifiedFill1000epData, ...verifiedFill1000eoData, ...verifiedFill1000enData, ...verifiedFill1000emData, ...verifiedFill1000elData, ...verifiedFill1000ekData, ...verifiedFill1000ejData, ...verifiedFill1000eiData, ...verifiedFill1000ehData, ...verifiedFill1000egData, ...verifiedFill1000efData, ...verifiedFill1000eeData, ...verifiedFill1000edData, ...verifiedFill1000ecData, ...verifiedFill1000ebData, ...verifiedFill1000eaData, ...verifiedFill1000dzData, ...verifiedFill1000dyData, ...verifiedFill1000dxData, ...verifiedFill1000dwData, ...verifiedFill1000dvData, ...verifiedFill1000duData, ...verifiedFill1000dtData, ...verifiedFill1000dsData, ...verifiedFill1000drData, ...verifiedFill1000dqData, ...verifiedFill1000dpData, ...verifiedFill1000doData, ...verifiedFill1000dnData, ...verifiedFill1000dmData, ...verifiedFill1000dlData, ...verifiedFill1000dkData, ...verifiedFill1000djData, ...verifiedFill1000diData, ...verifiedFill1000dhData, ...verifiedFill1000dgData, ...verifiedFill1000dfData, ...verifiedFill1000deData, ...verifiedFill1000ddData, ...verifiedFill1000dcData, ...verifiedFill1000dbData, ...verifiedFill1000daData, ...verifiedFill1000czData, ...verifiedFill1000cyData, ...verifiedFill1000cxData, ...verifiedFill1000cwData, ...verifiedFill1000cvData, ...verifiedFill1000cuData, ...verifiedFill1000ctData, ...verifiedFill1000csData, ...verifiedFill1000crData, ...verifiedFill1000cqData, ...verifiedFill1000cpData, ...verifiedFill1000coData, ...verifiedFill1000cnData, ...verifiedFill1000cmData, ...verifiedFill1000clData, ...verifiedFill1000ckData, ...verifiedFill1000cjData, ...verifiedFill1000ciData, ...verifiedFill1000chData, ...verifiedFill1000cgData, ...verifiedFill1000cfData, ...verifiedFill1000ceData, ...verifiedFill1000cdData, ...verifiedFill1000ccData, ...verifiedFill1000cbData, ...verifiedFill1000caData, ...verifiedFill1000bzData, ...verifiedFill1000byData, ...verifiedFill1000bxData, ...verifiedFill1000bwData, ...verifiedFill1000bvData, ...verifiedFill1000buData, ...verifiedFill1000btData, ...verifiedFill1000bsData, ...verifiedFill1000brData, ...verifiedFill1000bqData, ...verifiedFill1000bpData, ...verifiedFill1000boData, ...verifiedFill1000bnData, ...verifiedFill1000bmData, ...verifiedFill1000blData, ...verifiedFill1000bkData, ...verifiedFill1000bjData, ...latestVerifiedActiveProvidersData];
type EmailEvidence = { mainSlug: string; email: string; sourceUrl: string; verifiedAt: string };

const businessEmailEvidence = new Map(
  (businessEmailEvidenceData.records as readonly EmailEvidence[]).map((record) => [record.mainSlug, record]),
);

const clusterRegions: Record<Cluster, readonly RegionSlug[]> = {
  pensacola: ['pensacola-fl', 'gulf-breeze-fl', 'navarre-fl', 'perdido-key-fl'],
  alabama: ['orange-beach-al', 'mobile-al'],
  tampa: ['tampa-fl'],
  atlanta: ['atlanta-ga'],
};

const baseProviders: Record<Cluster, Partial<Record<TradeSlug, readonly Provider[]>>> = {
  pensacola: {
    'marine-services': [
      { name: 'Revolutions Marine', website: 'https://revolutionsmarinegulfcoast.com/' },
      { name: 'Gambill Marine Services', website: 'https://www.gambillmarineservices.com/' },
      { name: 'Gulf Breeze Marine', website: 'https://gulfbreezemarine.com/' },
      { name: 'Breeze Mobile Marine', website: 'https://www.breezemobilemarine.com/' },
    ],
    'fence-builders': [
      { name: 'Pensacola Roofing & Fencing', website: 'https://www.pensacolaroofing.org/fencing' },
      { name: 'Gulf Built Fence & Solutions', website: 'https://www.gulfbuiltsolutions.com/' },
      { name: 'Pensacola Fence Builders', website: 'https://pensacolafencebuilders.com/' },
      { name: 'Fence and Outdoor Services', website: 'https://www.kdfenceservices.com/' },
    ],
    landscaping: [
      { name: 'Breeze Lawns', website: 'https://www.breezelawns.com/' },
      { name: "Stevison's Landscaping", website: 'https://www.stevisonslandscaping.com/' },
      { name: 'Coastal Lawn & Landscaping', website: 'https://www.coastallawnandlandscaping.com/' },
      { name: 'Down to Earth Lawn Services', website: 'https://dtelawnservices.com/' },
    ],
    'pool-installation': [
      { name: 'Gulf Coast Pool & Spa', website: 'https://www.gulfcoastpoolandspa.com/' },
      { name: "Vaughn's Pools", website: 'https://www.vaughnspools.com/' },
      { name: 'Johnson Pools', website: 'https://www.johnsonpoolsinc.com/' },
      { name: "Fagan's Custom Pools", website: 'https://www.faganscustompools.com/' },
    ],
    'pool-service': [
      { name: 'Gulf Coast Pool & Spa', website: 'https://www.gulfcoastpoolandspa.com/' },
      { name: 'Peacock Pool Service', website: 'https://www.peacockpoolservices.com/' },
      { name: 'Pool Scouts of Pensacola', website: 'https://poolscouts.com/pensacola/' },
      { name: 'Leisure Time Pool Care', website: 'https://www.leisuretimepoolcare.com/' },
    ],
    'window-tinting': [
      { name: 'Perform X Window Tinting', website: 'https://www.performxwindowtinting.com/' },
      { name: 'Trent Tints', website: 'https://trenttints.com/' },
      { name: 'Elite Window Tinting', website: 'https://tintnavarre.com/' },
      { name: 'Glass Wrap', website: 'https://www.glasswrap.com/automotive/' },
    ],
    hvac: [
      { name: 'Pensacola Heating & Air', website: 'https://pensacolaheatingandair.com/' },
      { name: 'Air & Energy of Northwest Florida', website: 'https://www.airandenergynwfl.com/' },
      { name: 'Perdido Heating & Air', website: 'https://www.perdidoheatingandair.com/' },
      { name: 'Panhandle Heating & Air', website: 'https://www.panhandleheatingandair.com/' },
    ],
    'auto-mechanics': [
      { name: 'Pensacola A/C & Auto Service Center', website: 'https://www.pensacolaautosc.com/' },
      { name: 'Garage 850', website: 'https://www.garage850.com/' },
      { name: 'Gulf Breeze Automotive', website: 'https://gulfbreezeautomotive.com/' },
      { name: 'Key Auto Hospital', website: 'https://keyautohospital.com/' },
    ],
    'kitchen-bath-remodeling': [
      { name: "Boone's Kitchen, Bath & Patio", website: 'https://www.booneskbp.com/' },
      { name: 'CKD Remodeling', website: 'https://www.ckdremodeling.com/' },
      { name: 'Makeover Kitchen & Bath', website: 'https://www.makeoverkitchenbath.com/' },
      { name: 'Breeze Maintenance & Construction', website: 'https://breezemaintenancellc.com/' },
    ],
    handyman: [
      { name: 'HandyChief', website: 'https://handychief.com/' },
      { name: 'Brooking Handyman', website: 'https://brookinghandyman.com/' },
      { name: 'HomeStack Services', website: 'https://www.homestackservices.com/' },
      { name: 'Sun Coast General Property Services', website: 'https://suncoastgeneralpropertyservice.com/' },
    ],
    'tree-service': [
      { name: 'Gulf Coast Tree & Land', website: 'https://www.gulfcoasttreeandland.com/' },
      { name: 'Navarre Tree Service', website: 'https://navarretreeservice.org/' },
      { name: "Dempsey's Tree & Land", website: 'https://www.dempseystreeandland.com/' },
      { name: 'Down N Out Services', website: 'https://www.downnoutservices.com/' },
    ],
    concrete: [
      { name: 'Gulf Breeze Concrete Services', website: 'https://www.gulfbreezeconcreteservices.com/' },
      { name: 'Concrete EFX', website: 'https://www.pfcwest.com/' },
      { name: 'Navarre Concrete Pro', website: 'https://navarreconcretepro.com/' },
      { name: 'Jones & Sons Concrete', website: 'https://www.westpensacolaconcretecontractor.com/' },
    ],
    insulation: [
      { name: 'Prestige Insulation Solutions', website: 'https://prestigeinsulationsolutions.com/' },
      { name: 'SealTight Foam', website: 'https://www.sealtightfoam.com/' },
      { name: 'Panhandle Heating & Air', website: 'https://www.panhandleheatingandair.com/' },
      { name: 'Climatech', website: 'https://climatechproair.com/' },
    ],
    'pest-control': [
      { name: 'Navarre Pest Control', website: 'https://www.navarrepestcontrol.com/' },
      { name: 'Breeze Pest Control', website: 'https://breezepestcontrol.co/' },
      { name: 'Procare Pest Control', website: 'https://procarepestcontrol.com/' },
      { name: 'Bug Out Service', website: 'https://www.bugoutwf.com/' },
    ],
  },
  alabama: {
    'marine-services': [
      { name: 'Jones Marine Service', website: 'https://www.jonesmarineservice.com/' },
      { name: 'Advanced Marine & Power', website: 'https://www.advancedmarineandpower.com/' },
      { name: 'Exodus Marine Services', website: 'https://www.exodusmarineservices.com/' },
      { name: 'Barber Marina', website: 'https://www.barbermarina.com/' },
    ],
    'fence-builders': [
      { name: 'Mobile Fence', website: 'https://www.mobilefenceco.com/' },
      { name: 'Mobile Fence Pros', website: 'https://mobilefencepros.com/' },
      { name: 'Mitchell Fence', website: 'https://www.mitchellfence.com/' },
      { name: 'Axiom South', website: 'https://axiom-south.com/' },
    ],
    landscaping: [
      { name: 'DC Lawn & Landscape', website: 'https://www.dc-lawn.com/' },
      { name: 'Exterior Design Landscaping', website: 'https://myexteriordesignlandscaping.com/' },
      { name: 'Krob Landscape', website: 'https://www.kroblandscape.com/' },
      { name: 'MCL Landscaping', website: 'https://www.mcllandscaping.com/' },
    ],
    'pool-installation': [
      { name: 'Gulf Coast Pool Guys', website: 'https://www.gulfcoastpoolguys.com/' },
      { name: 'Poolmaster Services', website: 'https://www.poolmasterservicesinc.com/' },
      { name: 'Pools and Paradise', website: 'https://poolsandparadise.net/' },
      { name: 'Cox Pools', website: 'https://www.coxpoolsse.com/' },
    ],
    'pool-service': [
      { name: 'Alabama Poolworks', website: 'https://www.alabamapoolworks.com/' },
      { name: "O'Neals Pool Service", website: 'https://www.onealspool.com/' },
      { name: 'Complete Pool Care', website: 'https://www.ourpoolsource.com/' },
      { name: 'ASP Mobile', website: 'https://www.asppoolco.com/mobile/' },
    ],
    'window-tinting': [
      { name: 'LUX Customs', website: 'https://luxcustomsob.com/' },
      { name: 'Ramsey Auto Pros', website: 'https://ramseyautopros.com/window-tinting/' },
      { name: 'TwinTinting', website: 'https://www.twintinting.com/' },
      { name: 'Gulf Coast Tinting', website: 'https://gctint.com/' },
    ],
    hvac: [
      { name: 'Williamson Air Conditioning', website: 'https://www.williamsonair.com/' },
      { name: 'Keith Air', website: 'https://www.keithair.com/' },
      { name: 'Air Plus', website: 'https://www.airplusalabama.com/' },
      { name: 'Magnolia Air Solutions', website: 'https://www.magnoliaairsolutions.com/' },
    ],
    'auto-mechanics': [
      { name: 'Platinum Oil & Tire Plus', website: 'https://platinumoilandtireplus.com/' },
      { name: 'Elite Mobile Mechanic', website: 'https://www.elitemobilems.com/' },
      { name: 'Orange Beach Auto & Marine', website: 'https://orangebeachautomarine.com/' },
      { name: 'F&D Autocare', website: 'https://www.fanddautocare.com/' },
    ],
    'kitchen-bath-remodeling': [
      { name: 'Coast Design Kitchen & Bath', website: 'https://kitchensbycoastdesign.com/' },
      { name: 'Kitchen & Bath Center', website: 'https://www.kitchenandbathcenter.net/' },
      { name: 'Gulf Coast Home Remodel & Repair', website: 'https://www.homeremodelingorangebeachal.com/' },
      { name: 'Integrity Remodeling & Construction', website: 'https://www.builditwithintegrity.com/' },
    ],
    handyman: [
      { name: 'Orange Beach Handyman', website: 'https://orangebeachhandyman.com/' },
      { name: 'S&L Contractors', website: 'https://www.slcontractorsofal.com/' },
      { name: 'Ace Handyman Services South Baldwin County', website: 'https://www.acehandymanservices.com/offices/south-baldwin-county/' },
      { name: 'Gulf Coast Installations', website: 'https://www.gulfcoast-installs.com/' },
    ],
    'tree-service': [
      { name: 'Mobile Tree Service', website: 'https://treeservicemobile.com/' },
      { name: 'Spanish Fort Trees', website: 'https://www.spanishforttrees.com/' },
      { name: 'Next Step Tree Service', website: 'https://nextsteptreeservice.com/' },
      { name: 'Battiste Tree Service', website: 'https://www.battistetree.com/' },
    ],
    concrete: [
      { name: 'Mobile Concrete Pros', website: 'https://www.concrete-mobileal.com/' },
      { name: 'Concrete Contractors of Mobile', website: 'https://concretecontractorsmobileal.com/' },
      { name: 'Easy Pour Concrete', website: 'https://easypourconcrete.com/' },
      { name: 'Mobile Concrete Contractors', website: 'https://mobileconcretecontractors.com/' },
    ],
    insulation: [
      { name: 'SealTight Foam', website: 'https://www.sealtightfoam.com/' },
      { name: 'Gulf Coast Spray Foam', website: 'https://gcinsulation.com/' },
      { name: 'Eco Three', website: 'https://www.eco-three.com/' },
      { name: 'Insul8', website: 'https://insul8al.com/' },
    ],
    'pest-control': [
      { name: 'Orkin Mobile', website: 'https://www.orkin.com/locations/branch-908' },
      { name: 'Advanced Pest Control of Alabama', website: 'https://pestcontrolalabama.com/' },
      { name: 'Prewett Pest Control', website: 'https://www.prewettpestcontrol.com/' },
      { name: "Beebe's Pest & Termite Control", website: 'https://www.beebespest.com/' },
    ],
  },
  tampa: {
    'marine-services': [
      { name: 'Boat Services', website: 'https://boatservices.us/' },
      { name: 'Perfection Marine Services', website: 'https://perfectionmarineservices.com/' },
      { name: 'Riverside Marine Tampa', website: 'https://www.riversidetampa.com/' },
      { name: 'Westshore Marine', website: 'https://www.westshore-marine.com/' },
    ],
    'fence-builders': [
      { name: 'Tampa Fence Contractors', website: 'https://tampafencecontractors.com/' },
      { name: 'Florida Fence of Tampa', website: 'https://www.floridafence.com/' },
      { name: 'Tampa Fence Professional', website: 'https://www.tampafenceprofessional.com/' },
      { name: 'FloriFence', website: 'https://florifence.com/' },
    ],
    landscaping: [
      { name: 'Tampa Turf Services', website: 'https://www.tampaturfservices.com/' },
      { name: 'Palm & Paver', website: 'https://www.palmandpaver.com/' },
      { name: 'By Design Landscape Tampa', website: 'https://bydesignlandscapetampa.com/' },
      { name: 'Soho Landscape', website: 'https://www.soholandscape.com/' },
    ],
    'pool-installation': [
      { name: 'Guimar Pools', website: 'https://www.guimarpools.com/' },
      { name: 'Patio Pools', website: 'https://patiopools.com/' },
      { name: 'Real Pools', website: 'https://www.realpools.com/' },
      { name: 'Gulfstream Pools & Spas', website: 'https://www.gulfstreampools.com/' },
    ],
    'pool-service': [
      { name: 'ASP Tampa', website: 'https://www.asppoolco.com/tampa/' },
      { name: 'AquaSentry Tampa', website: 'https://www.aquasentrytampa.com/' },
      { name: 'Positive Pool Service', website: 'https://www.positivepoolservices.com/' },
      { name: 'Tampa Pool Services', website: 'https://tampapoolservicesinc.com/' },
    ],
    'window-tinting': [
      { name: 'Official Window Tinting', website: 'https://www.officialwindowtinting.com/' },
      { name: "Leo's Touch", website: 'https://www.leostouchwindowtinting.com/' },
      { name: 'Sun Stop of Tampa', website: 'https://www.sunstopoftampa.com/' },
      { name: 'Orange Tint & More', website: 'https://www.orangetintandmore.com/' },
    ],
    hvac: [
      { name: 'Sunstate Mechanical', website: 'https://www.hvacrepairtampa.com/' },
      { name: 'Caldeco', website: 'https://caldeco.net/' },
      { name: 'FL HVAC Team', website: 'https://www.flhvacteam.com/' },
      { name: 'Britton Air', website: 'https://www.brittonair.com/' },
    ],
    'auto-mechanics': [
      { name: 'AutoWorks of Tampa', website: 'https://autoworksoftampa.com/' },
      { name: 'Brazzeal Automotive', website: 'https://www.brazzealauto.com/' },
      { name: "Paul's Auto & Collision", website: 'https://autorepairtampabay.com/' },
      { name: 'Auto Rx of Tampa', website: 'https://www.autorxoftampa.com/' },
    ],
    'kitchen-bath-remodeling': [
      { name: 'Kitchen & Bath Designers Tampa', website: 'https://kitchenbathtampa.com/' },
      { name: 'Bath & Kitchen Gallery', website: 'https://www.tampakitchenandbath.com/' },
      { name: 'PROCRAFT', website: 'https://www.procraftkitchenandbathroom.com/' },
      { name: 'CMK Construction', website: 'https://www.cmkconstructioninc.com/' },
    ],
    handyman: [
      { name: 'Fix Tampa', website: 'https://www.fixtampa.com/' },
      { name: 'Tampa Works Handyman', website: 'https://tampaworkshandyman.com/' },
      { name: 'Tampa Bay Handyman Services', website: 'https://tampabayhandymanservices.com/' },
      { name: 'The Handyman Company Tampa', website: 'https://the-handyman-company.com/locations/tampa' },
    ],
    'tree-service': [
      { name: 'Bayshore Tree Service', website: 'https://www.bayshoretree.com/' },
      { name: "Pete & Ron's Tree Service", website: 'https://www.prtree.com/' },
      { name: 'Mid-Florida Tree Service', website: 'https://www.midfloridatreeservice.com/' },
      { name: 'Panorama Tree Care', website: 'https://www.panoramatreeservice.com/' },
    ],
    concrete: [
      { name: 'Tampa Concrete Contractors', website: 'https://tampaconcretecontractors.com/' },
      { name: 'Tampa Concrete & Construction', website: 'https://www.tampaconcreteconstruction.com/' },
      { name: 'Perkins Concrete', website: 'https://www.perkinsconcrete.com/' },
      { name: 'Concrete Driveway Co. Tampa', website: 'https://www.concretedriveway.com/service-area/tampa-fl' },
    ],
    insulation: [
      { name: 'IBP Tampa', website: 'https://www.ibptampa.com/' },
      { name: 'CQ Insulation', website: 'https://www.cqinsulation.com/' },
      { name: 'VR Insulation', website: 'https://www.vrinsulation.us/' },
      { name: 'Tampa Blown-In Insulation', website: 'https://www.tampablownininsulation.com/' },
    ],
    'pest-control': [
      { name: 'Truly Nolen Tampa', website: 'https://locations.trulynolen.com/fl/tampa/tampa-094.html' },
      { name: 'Tampa Pest Control Co.', website: 'https://tampapestco.com/' },
      { name: 'Best Termite & Pest Control', website: 'https://www.bestpestmanagement.com/' },
      { name: 'Arrow Environmental Services', website: 'https://www.arrowservices.com/' },
    ],
  },
  atlanta: {
    'marine-services': [
      { name: 'Atlanta Marine', website: 'https://www.atlantamarine.com/boat-repair-atlanta-ga' },
      { name: 'Boating Atlanta', website: 'https://www.boatingatlanta.net/service-repair-boats-dealership--service' },
      { name: 'The Boat Shop', website: 'https://theboatshops.com/schedule-service/' },
      { name: 'Atomic Marine & Machine', website: 'https://www.atomicmarineandmachine.com/' },
    ],
    'fence-builders': [
      { name: 'Atlanta Fence Company', website: 'https://www.atlantafencecompany.com/' },
      { name: 'FenceWorks of Georgia', website: 'https://www.fenceworksofga.com/' },
      { name: 'Superior Fence & Rail of Atlanta', website: 'https://fencebuilderatlanta.com/' },
      { name: 'Alpha Fence & Contracting', website: 'https://alphafenceatl.com/' },
    ],
    landscaping: [
      { name: 'Atlanta Turf & Tree', website: 'https://atlturf.com/' },
      { name: 'Gardens to Love', website: 'https://www.gardenstolove.com/' },
      { name: 'Gibbs Landscape', website: 'https://gibbslandscape.com/' },
      { name: 'Naturescapes', website: 'https://nscapes.com/' },
    ],
    'pool-installation': [
      { name: 'Atlantis Pools', website: 'https://atlantispoolsga.com/' },
      { name: 'Premier Pool Enterprises', website: 'https://www.premierpoolenterprises.com/' },
      { name: 'Sunbelt Pools of Georgia', website: 'https://sunbeltpoolsofgeorgia.com/' },
      { name: 'Custom Pools of Atlanta', website: 'https://www.custompoolsofatlanta.com/' },
    ],
    'pool-service': [
      { name: 'Paces Pool Service', website: 'https://www.pacespoolservice.com/' },
      { name: 'Pinnacle Pools', website: 'https://www.pinnaclepoolservices.com/' },
      { name: 'ASP Atlanta', website: 'https://www.asppoolco.com/atlanta/' },
      { name: 'SwimTech', website: 'https://swimtech.com/' },
    ],
    'window-tinting': [
      { name: 'Tint Atlanta', website: 'https://tintatlanta.com/' },
      { name: 'UHS Window Tinting and Blinds', website: 'https://windowtintingatlanta.com/' },
      { name: 'Jenkins Pro Window Tinting', website: 'https://www.jenkinsprowindowtinting.com/' },
      { name: 'Southern Sun Control', website: 'https://www.southernsuncontrol.com/' },
    ],
    hvac: [
      { name: 'Anchor Heating & Air', website: 'https://anchorac.com/' },
      { name: 'The AIR Company of Georgia', website: 'https://www.theaircompanyga.com/' },
      { name: 'PV Heating, Cooling & Plumbing', website: 'https://www.pvhvac.com/' },
      { name: 'Cunningham Associates Heating & Air', website: 'https://www.cunninghamhvac.com/' },
    ],
    'auto-mechanics': [
      { name: 'Automotive Service & Repair', website: 'https://asratlanta.com/' },
      { name: 'Anthem Automotive', website: 'https://www.anthemauto.com/' },
      { name: 'Professional Auto Repair', website: 'https://www.atlautorepair.com/' },
      { name: 'Motor City South', website: 'https://www.motorcitysouth.com/' },
    ],
    'kitchen-bath-remodeling': [
      { name: 'Bath & Kitchen Galleria', website: 'https://bathandkitchengalleria.com/' },
      { name: 'Dwell Remodeling', website: 'https://www.dwellremodeling.com/' },
      { name: 'Nuova Cabinets', website: 'https://www.nuovacabinets.com/' },
      { name: 'CSI Kitchen & Bath Studio', website: 'https://www.csikitchenandbath.com/' },
    ],
    handyman: [
      { name: 'Atlanta Handyman Service', website: 'https://theatlhandyman.com/' },
      { name: 'Atlanta Best Handyman', website: 'https://www.atlantabesthandyman.com/' },
      { name: 'Atlanta Handyman', website: 'https://atlantashandyman.com/' },
      { name: 'Your Handyman Atlanta', website: 'https://yourhandymanatlanta.com/' },
    ],
    'tree-service': [
      { name: 'Tree Atlanta', website: 'https://www.treeatlanta.com/' },
      { name: 'Atlanta Tree Company', website: 'https://www.atlantatreecompany.com/' },
      { name: 'Atlanta Forest Tree Service & Landscapes', website: 'https://www.atlantaforest.com/' },
      { name: 'Atlanta Arbor', website: 'https://www.atlantaarbor.com/' },
    ],
    concrete: [
      { name: 'Atlanta Concrete Company', website: 'https://atlconcretecompany.com/' },
      { name: 'Atlanta Concrete Contractors', website: 'https://www.atlantaconcretecontractors.com/' },
      { name: 'Southern Concrete', website: 'https://www.southernconcretega.com/' },
      { name: 'Titan Construction Group', website: 'https://www.titanconstructiongroupllc.com/' },
    ],
    insulation: [
      { name: 'Atlanta Insulation & Contracting Services', website: 'https://atlantainsulation.com/' },
      { name: 'Atlanta Insulation Contractor', website: 'https://atlantainsulationcontractor.com/' },
      { name: 'GCS Spray Foam Insulation', website: 'https://www.gcssprayfoam.com/' },
      { name: 'Insulation Over Atlanta', website: 'https://insulationoveratlanta.com/' },
    ],
    'pest-control': [
      { name: 'Atlanta Pest Control', website: 'https://atlantapestco.com/' },
      { name: 'Trinity Pest Management', website: 'https://www.trinitypestmanagementinc.com/' },
      { name: 'Action Plus Termite & Pest Control', website: 'https://actionplusga.com/' },
      { name: 'Active Pest Control', website: 'https://atlantapest.net/' },
    ],
  },
};

function normalizedWebsite(value: string) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    const path = url.pathname.replace(/\/+$/, '').toLowerCase();
    return `${host}${path}`;
  } catch {
    return value.trim().toLowerCase().replace(/\/+$/, '');
  }
}

function mergeProviders(base: readonly Provider[], additions: readonly Provider[]) {
  const seenNames = new Set<string>();
  const seenWebsites = new Set<string>();
  const additionsWithStableKeys = additions.map((provider) => ({
    ...provider,
    seedKey: `site-${slug(normalizedWebsite(provider.website))}`,
  }));

  return [...base, ...additionsWithStableKeys].filter((provider) => {
    const name = provider.name.trim().toLowerCase();
    const website = normalizedWebsite(provider.website);
    if (seenNames.has(name) || seenWebsites.has(website)) return false;
    seenNames.add(name);
    seenWebsites.add(website);
    return true;
  });
}

const researchedProviders: Record<
  Cluster,
  Partial<Record<TradeSlug, readonly Provider[]>>
> = expandedProviders;

const verifiedNewCategoryProviders: Record<
  Cluster,
  Partial<Record<TradeSlug, readonly Provider[]>>
> = newCategoryProviders;

function buildClusterProviders(cluster: Cluster) {
  const groups = {} as Record<TradeSlug, readonly Provider[]>;
  for (const trade of trades) {
    groups[trade.slug] = mergeProviders(
      baseProviders[cluster][trade.slug] ?? [],
      [
        ...(researchedProviders[cluster][trade.slug] ?? []),
        ...(verifiedNewCategoryProviders[cluster][trade.slug] ?? []),
      ],
    );
  }
  return groups;
}

const providers: Record<Cluster, Record<TradeSlug, readonly Provider[]>> = {
  pensacola: buildClusterProviders('pensacola'),
  alabama: buildClusterProviders('alabama'),
  tampa: buildClusterProviders('tampa'),
  atlanta: buildClusterProviders('atlanta'),
};

const regionNames = new Map(regions.map((region) => [region.slug, region.name]));

function websiteDomain(value: string) {
  try { return new URL(value).hostname.replace(/^www\./, '').toLowerCase(); }
  catch { return normalizedWebsite(value).split('/')[0]; }
}

// Confirmed alternate domains for the same operating business. Keep one
// identity when a current official domain replaces an older imported URL.
const duplicateDomainAliases: Readonly<Record<string, string>> = {
  'atoznwfl.com': 'appliance-repairs-destin.fl-biz.com',
  'arnettseptic.com': 'williamarnettseptic.com',
  'daphnetrees.com': 'chrisfrancistreecare.com',
};

function canonicalWebsiteDomain(value: string) {
  const domain = websiteDomain(value);
  return duplicateDomainAliases[domain] ?? domain;
}

const identityDomains = new Map<string, Set<string>>();
for (const groups of Object.values(providers)) for (const businesses of Object.values(groups)) for (const business of businesses) {
  const name = slug(business.name);
  const domains = identityDomains.get(name) ?? new Set<string>();
  domains.add(canonicalWebsiteDomain(business.website));
  identityDomains.set(name, domains);
}
for (const business of currentVerifiedActiveProvidersData as readonly VerifiedProvider[]) {
  const name = slug(business.name);
  const domains = identityDomains.get(name) ?? new Set<string>();
  domains.add(canonicalWebsiteDomain(business.website));
  identityDomains.set(name, domains);
}

/**
 * Name variants that are the same business (same website, only the legal suffix or wording differs).
 * Keys are the variant slugs; values are the canonical slug they merge into.
 */
export const duplicateSlugAliases: Readonly<Record<string, string>> = {
  'terminix': 'terminix-panama-city',
  'orkin': 'orkin-panama-city-branch-230',
  'perdido-heating-and-air': 'perdido-heating-air',
  'horizon-concrete-llc': 'horizon-concrete',
  'jones-roofing-inc': 'jones-roofing',
  'mitchell-fence-company': 'mitchell-fence',
  'pace-septic-service': 'pace-septic',
  'r-d-plumbing-co-llc': 'r-d-plumbing-co',
  'robert-s-painting-llc': 'robert-s-painting',
  'taurus-electrical-llc': 'taurus-electrical',
  'storm-force-shutter-solutions': 'storm-force-hurricane-shutters',
  'a-cut-above-landscaping-and-property-maintenance': 'a-cut-above-landscaping',
  'advantage-hvac-plumbing-and-electrical': 'advantage-hvac-plumbing-electrical',
};

function canonicalBusinessSlug(name: string, website: string) {
  const nameSlug = slug(name);
  const aliased = duplicateSlugAliases[nameSlug];
  if (aliased) return aliased;
  return (identityDomains.get(nameSlug)?.size ?? 0) > 1
    ? `${nameSlug}-${slug(canonicalWebsiteDomain(website))}`
    : nameSlug;
}

const clusterDirectorySeed = (Object.entries(providers) as [Cluster, Record<TradeSlug, readonly Provider[]>][])
  .flatMap(([cluster, tradeGroups]) => clusterRegions[cluster].flatMap((region) =>
    (Object.entries(tradeGroups) as [TradeSlug, readonly Provider[]][]).flatMap(([trade, businesses]) =>
      businesses.map((business, index) => {
        const mainSlug = canonicalBusinessSlug(business.name, business.website);
        const emailEvidence = businessEmailEvidence.get(mainSlug);
        return {
          id: `seed-v1-${region}-${trade}-${business.seedKey ?? index + 1}`,
          name: business.name,
          slug: `${slug(business.name)}-${region}-${trade}`,
          mainSlug,
          region,
          trade,
          location: regionNames.get(region) ?? region,
          summary: '',
          website: business.website,
          sourceUrl: business.website,
          sourceVerifiedAt: DIRECTORY_VERIFIED_AT,
          source: DIRECTORY_SOURCE,
          publicEmail: emailEvidence?.email ?? null,
          emailSourceUrl: emailEvidence?.sourceUrl ?? null,
          emailVerifiedAt: emailEvidence?.verifiedAt ?? null,
        };
      }),
    ),
  ));

const activeRegionSlugs = new Set<string>(activeRegions.map((region) => region.slug));
const tradeSlugs = new Set<string>(trades.map((trade) => trade.slug));
const seenPairWebsites = new Set(clusterDirectorySeed.map((business) => `${business.region}|${business.trade}|${normalizedWebsite(business.website)}`));
const seenBusinessSlugs = new Set(clusterDirectorySeed.map((business) => business.slug));

const verifiedDirectorySeed = (currentVerifiedActiveProvidersData as readonly VerifiedProvider[])
  .flatMap((business) => business.regions.flatMap((region) => business.trades.map((trade) => {
    if (!activeRegionSlugs.has(region) || !tradeSlugs.has(trade)) return null;
    const businessSlug = `${slug(business.name)}-${region}-${trade}`;
    const mainSlug = canonicalBusinessSlug(business.name, business.website);
    const emailEvidence = businessEmailEvidence.get(mainSlug);
    return {
      id: `verified-v1-${region}-${trade}-${slug(normalizedWebsite(business.website))}`,
      name: business.name,
      slug: businessSlug,
      mainSlug,
      region,
      trade,
      location: regionNames.get(region) ?? region,
      summary: business.summary ?? '',
      website: business.website,
      sourceUrl: business.sourceUrl ?? business.website,
      sourceVerifiedAt: business.sourceVerifiedAt ?? DIRECTORY_VERIFIED_AT,
      source: DIRECTORY_SOURCE,
      publicEmail: emailEvidence?.email ?? null,
      emailSourceUrl: emailEvidence?.sourceUrl ?? null,
      emailVerifiedAt: emailEvidence?.verifiedAt ?? null,
    };
  })))
  .filter((business): business is NonNullable<typeof business> => business !== null)
  .filter((business) => {
    const pairWebsite = `${business.region}|${business.trade}|${normalizedWebsite(business.website)}`;
    if (seenPairWebsites.has(pairWebsite) || seenBusinessSlugs.has(business.slug)) return false;
    seenPairWebsites.add(pairWebsite);
    seenBusinessSlugs.add(business.slug);
    return true;
  });

// Mark's November 5 policy is local/regional brands only. A national brand's
// local office or verified service area does not make it eligible. Keep source
// records intact, but never allow a city/category exception through this filter.
// Retained as a false-only compatibility export for historical audit scripts.
export function isAuditedExcludedDomainPlacement(business: { region: string; trade: string; website: string }) {
  void business;
  return false;
}

export const directorySeed = [...clusterDirectorySeed, ...verifiedDirectorySeed].filter((business) =>
  !isExcludedWebsite(business.website, business.trade),
);

export const directoryStats = {
  cities: activeRegions.length,
  categories: trades.length,
  pages: activeRegions.length * trades.length,
  listings: directorySeed.length,
};
