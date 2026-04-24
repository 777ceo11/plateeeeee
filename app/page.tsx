"use client";

import React, { useState, useEffect } from "react";

interface Report {
  id: string;
  carName: string;
  date: string;
  status: "completed" | "processing";
  data?: any;
}

interface ImageSection {
  id: string;
  title: string;
  description: string;
  images: string[];
}

interface TextSection {
  id: string;
  title: string;
  value: string;
}

export default function Home() {
  const [reports, setReports] = useState<Report[]>([
    { id: "3", carName: "제네시스 G80 (12가 3456)", date: "2024.04.15", status: "completed", data: { 
      basic_info: "제네시스 G80 (12가 3456) / 2021년식 / 50,000km / 휘발유 / 흰색",
      attractiveness: "총점 85점 - 우수한 외관 상태",
      reasons_to_buy: "1인 신조, 짧은 주행거리",
      reasons_not_to_buy: "미세한 보험 이력",
      conclusion: "매우 추천",
      price_analysis: "감가 방어 양호",
      extra_costs: "이전등록비 약 200만원",
      special_notes: "리콜 완료",
      insurance_analysis: "범퍼 단순 교체",
      inspection_analysis: "특이사항 없음",
      maintenance_history: "엔진오일 최근 교체",
      negotiation_strategy: "정찰제 매장",
      checklist: "타이어 트레드 확인"
    }},
  ]);

  const [activeReportId, setActiveReportId] = useState<string | null>(null);
  const [isInputMode, setIsInputMode] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [editingIds, setEditingIds] = useState<string[]>([]);
  const [pdfHtml, setPdfHtml] = useState<string | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // Image Upload Sections
  const [imageSections, setImageSections] = useState<ImageSection[]>([
    { id: "details", title: "차량 세부 정보", description: "차량의 주요 스펙과 외관 정보 요약", images: [] },
    { id: "owner", title: "소유자 변경 이력", description: "과거 소유주 변경 시점 및 횟수 기록", images: [] },
    { id: "insurance_img", title: "보험 이력 이미지", description: "사고 유무 및 보험 처리 상세 내역", images: [] },
    { id: "inspection_img", title: "성능점검표 이미지", description: "법적 성능 점검 및 상태 진단 결과", images: [] },
    { id: "maintenance_img", title: "정비 이력 이미지", description: "공식/사설 센터 정비 및 소모품 교체 기록", images: [] },
    { id: "special_img", title: "특이사항 이미지", description: "압류/저당, 리콜 등 기타 특이사항 기록", images: [] },
  ]);

  // New Text Input Sections
  const [textSections, setTextSections] = useState<TextSection[]>([
    { id: "basic_info", title: "차량 기본 정보", value: "" },
    { id: "attractiveness", title: "매력도 지수", value: "" },
    { id: "reasons_to_buy", title: "구매해야 할 이유", value: "" },
    { id: "reasons_not_to_buy", title: "구매하지 말아야 할 이유", value: "" },
    { id: "conclusion", title: "결론 코멘트", value: "" },
    { id: "price_analysis", title: "가격 분석", value: "" },
    { id: "extra_costs", title: "추정 부대비용", value: "" },
    { id: "special_notes", title: "매물 특이사항", value: "" },
    { id: "insurance_analysis", title: "보험이력 분석", value: "" },
    { id: "inspection_analysis", title: "성능점검표 분석", value: "" },
    { id: "maintenance_history", title: "정비이력", value: "" },
    { id: "negotiation_strategy", title: "딜러와 협상 전략(재고현황 정보)", value: "" },
    { id: "checklist", title: "상기 정보에 기반한 실차 체크리스트", value: "" },
  ]);

  // Load from Google Sheets on mount
  useEffect(() => {
    const fetchReports = async () => {
      try {
        const response = await fetch("/api/save-to-sheets");
        if (response.ok) {
          const data = await response.json();
          // GAS에서 가져온 데이터가 배열인 경우에만 설정
          if (Array.isArray(data)) {
            setReports(data.reverse()); // 최신순으로 정렬
          }
        }
      } catch (e) {
        console.error("Failed to fetch reports from Sheets", e);
      }
    };
    fetchReports();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const showToast = (message: string) => setToast(message);

  const handleFileUpload = (sectionId: string, files: FileList | null) => {
    if (!files) return;

    const currentSection = imageSections.find(s => s.id === sectionId);
    if (currentSection && currentSection.images.length >= 3) {
      showToast("섹션당 최대 3개의 이미지만 업로드 가능합니다.");
      return;
    }

    const newImages = Array.from(files)
      .slice(0, 3 - (currentSection?.images.length || 0))
      .map((file) => URL.createObjectURL(file));

    setImageSections((prev) =>
      prev.map((section) =>
        section.id === sectionId
          ? { ...section, images: [...section.images, ...newImages].slice(0, 3) }
          : section
      )
    );
    showToast(`${newImages.length}개의 이미지가 추가되었습니다.`);
  };

  const removeImage = (sectionId: string, index: number) => {
    setImageSections((prev) =>
      prev.map((section) =>
        section.id === sectionId
          ? { ...section, images: section.images.filter((_, i) => i !== index) }
          : section
      )
    );
  };

  const toggleEdit = (id: string) => {
    setEditingIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
    if (!editingIds.includes(id)) {
      showToast(`${id} 필드 수정 모드 활성화`);
    } else {
      showToast(`${id} 필드 수정 반영 완료`);
      // 수정한 내용을 구글 시트에 즉시 반영
      syncEditToSheets(textSections);
    }
  };

  const renderValue = (val: any) => {
    if (!val) return "";
    if (typeof val === 'object') return JSON.stringify(val, null, 2);
    return val;
  };

  const handleTextChange = (id: string, value: string) => {
    setTextSections(prev => prev.map(s => s.id === id ? { ...s, value } : s));
  };

  const downloadAsTxt = () => {
    try {
      const fullBasicInfo = textSections.find(s => s.id === "basic_info")?.value || "새로운 리포트";
      const titleMatch = fullBasicInfo.match(/^[^\/]+/);
      const filename = (titleMatch ? titleMatch[0].trim() : "차량분석리포트") + ".txt";

      let content = `[PLATE AI 분석 리포트]\n`;
      content += `완료일: ${new Date().toLocaleDateString()}\n\n`;

      textSections.forEach(section => {
        const val = activeReportId ? activeReport?.data?.[section.id] : section.value;
        content += `[${section.title}]\n${val || "내용 없음"}\n\n`;
      });

      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showToast("텍스트 파일이 다운로드되었습니다.");
    } catch (error) {
      console.error(error);
      showToast("파일 생성 중 오류가 발생했습니다.");
    }
  };

  const handleGeneratePdfHtml = async () => {
    try {
      setIsGeneratingPdf(true);
      showToast("전문 PDF 리포트 디자인 생성 중...");
      
      const fullBasicInfo = textSections.find(s => s.id === "basic_info")?.value || "새로운 리포트";
      const titleMatch = fullBasicInfo.match(/^[^\/]+/);
      const carTitle = titleMatch ? titleMatch[0].trim() : "차량분석리포트";

      const response = await fetch("/api/generate-pdf-html", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sections: textSections,
          carTitle: carTitle
        })
      });

      if (!response.ok) throw new Error("리포트 생성 실패");
      
      const { html } = await response.json();
      setPdfHtml(html);
      showToast("리포트 디자인이 완성되었습니다.");
    } catch (error) {
      console.error(error);
      showToast("리포트 생성 중 오류가 발생했습니다.");
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const resetAll = () => {
    setImageSections(prev => prev.map(s => ({ ...s, images: [] })));
    setTextSections(prev => prev.map(s => ({ ...s, value: "" })));
    showToast("모든 데이터가 초기화되었습니다.");
  };

  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Helper to convert File or Blob URL to Base64
  const toBase64 = (url: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      fetch(url)
        .then(res => res.blob())
        .then(blob => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
    });
  };

  const handleStartAnalysis = async () => {
    setIsAnalyzing(true);
    showToast("AI가 이미지를 판독하고 데이터를 분석 중입니다...");
    
    try {
      // 1. Prepare images (convert to base64)
      const allImages = await Promise.all(
        imageSections.flatMap(section => 
          section.images.map(async (url) => ({
            section: section.title,
            data: await toBase64(url)
          }))
        )
      );

      // 2. Call our API
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          images: allImages,
          sections: textSections
        })
      });

      const aiResult = await response.json();

      if (!response.ok) {
        throw new Error(aiResult.details || aiResult.error || "Analysis failed");
      }

      // 3. Update text sections with AI results
      setTextSections(prev => prev.map(section => ({
        ...section,
        value: aiResult[section.id] || section.value
      })));

      setIsInputMode(true); // Stay in input mode to show the filled text boxes
      showToast("AI 분석이 완료되어 상세정보 필드가 작성되었습니다.");
    } catch (error) {
      console.error(error);
      showToast("분석 중 오류가 발생했습니다. API 키 설정을 확인해주세요.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveToSheets = async () => {
    try {
      showToast("구글 시트에 저장 중...");
      const response = await fetch("/api/save-to-sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sections: textSections
        })
      });

      if (!response.ok) throw new Error("저장 실패");

      // 리스트에 추가 (제목 추출: "차량명 (차량번호)" 형식만 남김)
      const fullBasicInfo = textSections.find(s => s.id === "basic_info")?.value || "새로운 리포트";
      const titleMatch = fullBasicInfo.match(/^[^\/]+/); // 슬래시(/) 이전의 내용만 추출
      const carTitle = titleMatch ? titleMatch[0].trim() : fullBasicInfo;
      
      const newReport: Report = {
        id: Date.now().toString(),
        carName: carTitle, 
        date: new Date().toLocaleDateString(),
        status: "completed",
        data: textSections.reduce((acc, curr) => ({ ...acc, [curr.id]: curr.value }), {})
      };

      setReports(prev => [newReport, ...prev]);
      setActiveReportId(newReport.id);
      setIsInputMode(true); // 저장 후에도 입력 모드 유지 (데이터 확인용)

      showToast("구글 시트 및 히스토리에 성공적으로 저장되었습니다!");
      
      // 시트에서 목록 다시 불러오기 (ID 정합성을 위해)
      const refreshResponse = await fetch("/api/save-to-sheets");
      if (refreshResponse.ok) {
        const refreshData = await refreshResponse.json();
        if (Array.isArray(refreshData)) {
          setReports(refreshData.reverse());
        }
      }
    } catch (error) {
      console.error(error);
      showToast("저장 중 오류가 발생했습니다. GAS 설정을 확인해주세요.");
    }
  };

  const handleDeleteReport = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm("이 리포트를 삭제하시겠습니까? 구글 시트에서도 삭제됩니다.")) return;

    try {
      showToast("삭제 중...");
      const response = await fetch("/api/save-to-sheets", {
        method: "POST", // GAS는 기본적으로 POST로 DELETE 요청 수신 가능
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method: "DELETE",
          id: id
        })
      });

      if (!response.ok) throw new Error("삭제 실패");

      setReports(prev => prev.filter(r => r.id !== id));
      if (activeReportId === id) {
        setActiveReportId(null);
        resetAll();
      }
      showToast("삭제되었습니다.");
    } catch (error) {
      console.error(error);
      showToast("삭제 중 오류가 발생했습니다.");
    }
  };

  const syncEditToSheets = async (updatedSections: TextSection[]) => {
    if (!activeReportId || activeReportId.startsWith('new_')) return;

    try {
      await fetch("/api/save-to-sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method: "UPDATE",
          id: activeReportId,
          sections: updatedSections
        })
      });
      // 로컬 상태 업데이트
      setReports(prev => prev.map(r => 
        r.id === activeReportId 
          ? { ...r, data: updatedSections.reduce((acc, curr) => ({ ...acc, [curr.id]: curr.value }), {}) } 
          : r
      ));
    } catch (error) {
      console.error("Sync Error:", error);
    }
  };

  const activeReport = reports.find(r => r.id === activeReportId);

  return (
    <div className="dashboard-container">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 bg-black text-white px-6 py-3 rounded-full text-xs font-bold shadow-2xl z-50 animate-bounce">
          {toast}
        </div>
      )}

      {/* Sidebar */}
      <aside className="sidebar">
        <div 
          className="flex items-center gap-3 mb-6 px-2 cursor-pointer"
          onClick={() => { setIsInputMode(true); setActiveReportId(null); }}
        >
          <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-extrabold tracking-tighter">PLATE AI</h2>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Dashboard</p>
          </div>
        </div>

        <div className="relative mb-6">
          <input 
            type="text" 
            placeholder="리포트 검색..." 
            className="w-full bg-gray-50 border border-gray-100 rounded-lg py-2 px-4 text-xs focus:outline-none focus:border-black transition-all"
          />
        </div>

        <div className="flex flex-col gap-1 overflow-y-auto pr-1">
          <p className="text-[10px] font-black text-gray-300 uppercase tracking-[0.2em] px-2 mb-3">
            Reports History
          </p>
          {reports.map((report) => (
            <div
              key={report.id}
              className={`report-item group/item ${activeReportId === report.id ? "active" : ""}`}
              onClick={() => {
                setActiveReportId(report.id);
                setIsInputMode(true); // 입력 모드로 열기
                // 저장된 데이터로 입력 필드 채우기
                if (report.data) {
                  setTextSections(prev => prev.map(s => ({
                    ...s,
                    value: report.data[s.id] || ""
                  })));
                }
              }}
            >
              <div className="flex justify-between items-start">
                <p className="font-bold text-[13px] tracking-tight">{report.carName}</p>
                <button 
                  onClick={(e) => handleDeleteReport(e, report.id)}
                  className="opacity-0 group-hover/item:opacity-100 text-gray-400 hover:text-red-500 transition-all"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
              <div className="flex justify-between items-center mt-2">
                <p className="text-[11px] text-gray-400 font-medium">{report.date}</p>
                <div className={`status-badge ${report.status === 'completed' ? 'bg-black text-white' : 'bg-gray-100 text-gray-400'}`}>
                  {report.status === 'completed' ? 'DONE' : 'PENDING'}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-auto pt-6 border-t border-gray-50">
          <button 
            className="btn-primary w-full text-xs py-4 uppercase tracking-widest flex items-center justify-center gap-2"
            onClick={() => { setIsInputMode(true); setActiveReportId(null); }}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            New Project
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {isInputMode ? (
          <>
            <header className="mb-12 flex justify-between items-end">
              <div>
                {activeReportId && (
                  <p className="text-sm font-black text-black mb-1 px-1 bg-gray-100 w-fit rounded">
                    {activeReport?.carName}
                  </p>
                )}
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-8 h-1 bg-black rounded-full"></span>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Report Generator</p>
                </div>
                <h1 className="text-4xl font-black tracking-tight">리포트 데이터 입력</h1>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-400 font-medium mb-1">Step 01 / Data Collection</p>
                <div className="w-32 h-1 bg-gray-100 rounded-full overflow-hidden">
                  <div className="w-1/3 h-full bg-black"></div>
                </div>
              </div>
            </header>

            {/* Image Sections Grid */}
            <div className="section-grid">
              {imageSections.map((section) => (
                <div key={section.id} className="upload-card">
                  <div>
                    <h3 className="font-bold text-lg tracking-tight mb-1">{section.title}</h3>
                    <p className="text-xs text-gray-400 font-medium">{section.description}</p>
                  </div>
                  
                  <div 
                    className="drop-zone"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleFileUpload(section.id, e.dataTransfer.files);
                    }}
                    onClick={() => {
                      const input = document.createElement("input");
                      input.type = "file";
                      input.multiple = true;
                      input.accept = "image/*";
                      input.onchange = (e) => {
                        const files = (e.target as HTMLInputElement).files;
                        handleFileUpload(section.id, files);
                      };
                      input.click();
                    }}
                  >
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-10 h-10 bg-white border border-gray-100 rounded-full flex items-center justify-center shadow-sm">
                        <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                        </svg>
                      </div>
                      <p className="text-[11px] font-bold text-gray-500 uppercase tracking-tighter">이미지 추가 (최대 3개)</p>
                    </div>
                  </div>

                  {section.images.length > 0 && (
                    <div className="image-preview-grid">
                      {section.images.map((img, idx) => (
                        <div key={idx} className="preview-thumbnail group">
                          <img src={img} alt={`Preview ${idx}`} />
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              removeImage(section.id, idx);
                            }}
                            className="absolute inset-0 bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center backdrop-blur-[2px]"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Analysis Button - Centered below the grid */}
            <div className="mt-12 flex justify-center">
              <button 
                disabled={isAnalyzing}
                className={`btn-primary px-16 py-4 text-sm font-bold uppercase tracking-[0.2em] shadow-lg transition-all ${isAnalyzing ? 'opacity-50 cursor-not-allowed' : 'hover:scale-105 active:scale-95'}`}
                onClick={handleStartAnalysis}
              >
                {isAnalyzing ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    <span>분석 중...</span>
                  </div>
                ) : "분석하기"}
              </button>
            </div>

            {/* Spacer */}
            <div className="h-40 md:h-60" />

            {/* Text Input Sections */}
            <div className="flex flex-col gap-8 mb-16 pt-20 border-t border-gray-100">
              <h2 className="text-2xl font-black border-l-4 border-black pl-4 mb-4">상세정보</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-10">
                {textSections.map((section) => (
                  <div key={section.id} className="flex flex-col gap-2 group">
                    <div className="flex justify-between items-center">
                      <label className="text-sm font-bold text-gray-700">{section.title}</label>
                      <div className="flex gap-2">
                        {!editingIds.includes(section.id) ? (
                          <button 
                            onClick={() => toggleEdit(section.id)}
                            className="text-[10px] font-bold bg-gray-100 text-gray-500 px-2 py-1 rounded hover:bg-black hover:text-white transition-all"
                          >
                            수정
                          </button>
                        ) : (
                          <button 
                            onClick={() => toggleEdit(section.id)}
                            className="text-[10px] font-bold bg-green-500 text-white px-2 py-1 rounded hover:bg-green-600 transition-all flex items-center gap-1"
                          >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                            반영
                          </button>
                        )}
                      </div>
                    </div>
                    <textarea 
                      value={section.value}
                      onChange={(e) => handleTextChange(section.id, e.target.value)}
                      placeholder={`${section.title} 내용을 입력하세요...`}
                      readOnly={!editingIds.includes(section.id)}
                      className={`w-full min-h-[120px] rounded-xl p-4 text-sm transition-all resize-none shadow-sm ${
                        editingIds.includes(section.id) 
                          ? "bg-white border-2 border-black focus:outline-none" 
                          : "bg-gray-50 border border-gray-100 text-gray-500 cursor-not-allowed"
                      }`}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-16 flex flex-col items-center gap-6 border-t border-gray-100 pt-10">
              <div className="flex gap-4 w-full max-w-xl">
                <button 
                  onClick={handleSaveToSheets}
                  className="flex-1 bg-green-600 text-white py-5 rounded-xl font-black uppercase tracking-widest hover:bg-green-700 transition-all shadow-lg active:scale-95"
                >
                  구글 시트에 저장
                </button>
                <button 
                  onClick={() => setIsInputMode(false)}
                  className="flex-1 btn-primary py-5 rounded-xl font-black uppercase tracking-widest shadow-2xl hover:scale-105 active:scale-95 transition-all"
                >
                  리포트 결과 보기
                </button>
              </div>
              <button 
                onClick={resetAll}
                className="text-sm font-bold text-gray-400 hover:text-black transition-colors flex items-center gap-2"
              >
                초기화하기
              </button>
            </div>
          </>
        ) : (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <header className="mb-12 flex justify-between items-start">
              <div>
                <button 
                  onClick={() => setIsInputMode(true)}
                  className="text-xs font-bold text-gray-400 hover:text-black flex items-center gap-1 mb-4 transition-colors"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                  데이터 수정하러 가기
                </button>
                <h1 className="text-4xl font-black tracking-tight mb-2">
                  {activeReportId ? activeReport?.carName : renderValue(textSections.find(s => s.id === "basic_info")?.value) || "분석 리포트"}
                </h1>
                <p className="text-gray-400 font-medium">분석 완료일: {activeReportId ? activeReport?.date : new Date().toLocaleDateString()}</p>
              </div>
              <div className="flex gap-4">
                <button 
                  onClick={downloadAsTxt}
                  className="btn-primary py-4 px-8 shadow-xl hover:shadow-black/10 transition-all"
                >
                  텍스트 파일 저장
                </button>
                <button 
                  onClick={handleGeneratePdfHtml}
                  disabled={isGeneratingPdf}
                  className="bg-black text-white py-4 px-8 rounded-xl font-bold hover:bg-gray-800 transition-all flex items-center gap-2 shadow-xl"
                >
                  {isGeneratingPdf ? "디자인 생성 중..." : "전문 PDF 리포트 생성"}
                </button>
                <button className="border-2 border-black text-black font-bold px-8 rounded-xl hover:bg-gray-50 transition-all">공유</button>
              </div>
            </header>

            <div className="bg-white border border-gray-100 rounded-3xl p-10 shadow-sm min-h-[600px]">
              <div className="prose prose-slate max-w-none">
                <div className="space-y-12">
                  {textSections.map((section) => {
                    const value = activeReportId ? activeReport?.data?.[section.id] : section.value;
                    return (
                      <div key={section.id} className="border-b border-gray-50 pb-8 last:border-0">
                        <h3 className="text-lg font-black text-black mb-4 flex items-center gap-2">
                          <span className="w-1.5 h-6 bg-black rounded-full"></span>
                          [{section.title}]
                        </h3>
                        <div className="text-gray-600 leading-relaxed whitespace-pre-wrap pl-4 border-l-2 border-gray-50 font-medium">
                          {renderValue(value) || "내용 없음"}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-12 text-center text-gray-400 text-xs font-bold uppercase tracking-widest">
              PLATE AI - Premium Vehicle Analysis Report
            </div>
          </div>
        )}
      </main>

      {/* PDF Preview Modal */}
      {pdfHtml && (
        <div className="fixed inset-0 bg-black/90 z-[100] flex flex-col p-4 md:p-10 animate-in fade-in duration-300">
          <div className="flex justify-between items-center mb-6 text-white max-w-5xl mx-auto w-full">
            <h2 className="text-xl font-black">전문 리포트 프리뷰</h2>
            <div className="flex gap-4">
              <button 
                onClick={() => {
                  const win = window.open("", "_blank");
                  if (win) {
                    win.document.write(pdfHtml);
                    win.document.close();
                    win.print();
                  }
                }}
                className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg font-bold transition-all flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                PDF로 저장하기
              </button>
              <button 
                onClick={() => setPdfHtml(null)}
                className="bg-white/10 hover:bg-white/20 text-white px-6 py-2 rounded-lg font-bold transition-all"
              >
                닫기
              </button>
            </div>
          </div>
          <div className="flex-1 w-full max-w-5xl mx-auto bg-white rounded-3xl overflow-hidden shadow-2xl">
            <iframe 
              srcDoc={pdfHtml} 
              className="w-full h-full border-none"
              title="PDF Report Preview"
            />
          </div>
        </div>
      )}
    </div>
  );
}
