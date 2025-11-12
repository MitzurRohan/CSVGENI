import React, { useState, useCallback, useMemo } from 'react';
import { generateMetadata } from './services/geminiService';
import { MediaFile, ControlsState, GenerationStatus, Metadata, VectorInputType } from './types';

// SVG Icons defined as separate components
const IconUpload: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
    </svg>
);
const IconSpinner: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} animate-spin="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);
const IconX: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
);
const IconFile: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>
);
const IconCheckCircle: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);
const IconExclamationCircle: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);

// File Upload Component
const FileUpload: React.FC<{ onFilesAdded: (files: File[]) => void, disabled: boolean }> = ({ onFilesAdded, disabled }) => {
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            onFilesAdded(Array.from(e.target.files));
        }
    };

    const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.dataTransfer.files) {
            onFilesAdded(Array.from(e.dataTransfer.files));
        }
    };

    const handleDragOver = (e: React.DragEvent<HTMLLabelElement>) => {
        e.preventDefault();
        e.stopPropagation();
    };

    return (
        <label
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            className={`flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-lg transition-colors ${disabled ? 'cursor-not-allowed bg-gray-800/50 border-gray-700' : 'cursor-pointer bg-gray-900 border-gray-700 hover:bg-gray-800 hover:border-blue-500'}`}
        >
            <div className="flex flex-col items-center justify-center pt-5 pb-6 text-gray-400">
                <IconUpload className="w-10 h-10 mb-3" />
                <p className="mb-2 text-sm"><span className="font-semibold text-blue-400">Click to upload</span> or drag and drop</p>
                <p className="text-xs">JPG, PNG, MP4, MOV, SVG, EPS, AI</p>
            </div>
            <input id="dropzone-file" type="file" className="hidden" multiple onChange={handleFileChange} disabled={disabled} accept="image/*,video/*,.svg,.eps,.ai" />
        </label>
    );
};


// Controls Sidebar Component
const ControlsSidebar: React.FC<{
    controls: ControlsState;
    onControlChange: <K extends keyof ControlsState>(key: K, value: ControlsState[K]) => void;
    onGenerateAll: () => void;
    onClearAll: () => void;
    onExportCsv: () => void;
    isGenerating: boolean;
    canGenerate: boolean;
    canExport: boolean;
}> = ({ controls, onControlChange, onGenerateAll, onClearAll, onExportCsv, isGenerating, canGenerate, canExport }) => {
    
    const handleNestedChange = <T extends 'prefix' | 'suffix' | 'negativeKeywords'>(key: T, subKey: 'enabled' | 'value', value: boolean | string) => {
        onControlChange(key, { ...controls[key], [subKey]: value });
    };

    return (
        <aside className="w-full lg:w-96 bg-gray-900 p-4 space-y-6 overflow-y-auto">
            <h2 className="text-xl font-bold text-white">Generation Controls</h2>

            {/* Main Buttons */}
            <div className="space-y-2">
                <button onClick={onGenerateAll} disabled={isGenerating || !canGenerate || !controls.apiKey} className="w-full bg-blue-500 hover:bg-blue-400 text-white font-bold py-2 px-4 rounded transition disabled:bg-gray-600 disabled:cursor-not-allowed flex items-center justify-center">
                    {isGenerating && <IconSpinner className="w-5 h-5 mr-2" />}
                    {isGenerating ? 'Generating...' : 'Generate All'}
                </button>
                 {!controls.apiKey && <p className="text-xs text-yellow-400 text-center">API Key is required to generate.</p>}
                <div className="flex space-x-2">
                    <button onClick={onClearAll} disabled={isGenerating} className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded transition disabled:bg-gray-500 disabled:cursor-not-allowed">Clear All</button>
                    <button onClick={onExportCsv} disabled={isGenerating || !canExport} className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded transition disabled:bg-gray-500 disabled:cursor-not-allowed">Export CSV</button>
                </div>
            </div>

            {/* Model & Platform */}
            <div className="space-y-4 pt-4 border-t border-gray-700">
                <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">AI Model</label>
                    <div className="flex items-center space-x-2 p-1 bg-gray-800 rounded-md">
                        <button onClick={() => onControlChange('useProModel', false)} className={`flex-1 text-sm py-1 rounded ${!controls.useProModel ? 'bg-blue-500 text-white' : 'text-gray-300'}`}>Flash</button>
                        <button onClick={() => onControlChange('useProModel', true)} className={`flex-1 text-sm py-1 rounded ${controls.useProModel ? 'bg-blue-500 text-white' : 'text-gray-300'}`}>Pro 2.5</button>
                    </div>
                </div>
            </div>

            {/* Sliders */}
            <div className="space-y-4 pt-4 border-t border-gray-700">
                <div>
                    <label htmlFor="titleLength" className="flex justify-between text-sm font-medium text-gray-300">Title Length <span>{controls.titleLength}</span></label>
                    <input id="titleLength" type="range" min="50" max="80" value={controls.titleLength} onChange={(e) => onControlChange('titleLength', parseInt(e.target.value))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" />
                </div>
                <div>
                    <label htmlFor="descriptionLength" className="flex justify-between text-sm font-medium text-gray-300">Description Length <span>{controls.descriptionLength}</span></label>
                    <input id="descriptionLength" type="range" min="100" max="200" value={controls.descriptionLength} onChange={(e) => onControlChange('descriptionLength', parseInt(e.target.value))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" />
                </div>
                <div>
                    <label htmlFor="keywordsCount" className="flex justify-between text-sm font-medium text-gray-300">Keywords Count <span>{controls.keywordsCount}</span></label>
                    <input id="keywordsCount" type="range" min="20" max="50" value={controls.keywordsCount} onChange={(e) => onControlChange('keywordsCount', parseInt(e.target.value))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" />
                </div>
            </div>
            
            {/* Advanced Controls */}
            <div className="space-y-4 pt-4 border-t border-gray-700">
                <h3 className="text-md font-semibold text-white">Advanced</h3>
                <div className="space-y-2">
                    <label htmlFor="vectorInputType" className="block text-sm font-medium text-gray-300 mb-1">Vector Type</label>
                    <select id="vectorInputType" value={controls.vectorInputType} onChange={(e) => onControlChange('vectorInputType', e.target.value as VectorInputType)} className="w-full bg-gray-800 border border-gray-700 text-white text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2">
                        {Object.values(VectorInputType).map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                </div>
                {['prefix', 'suffix', 'negativeKeywords'].map((key) => (
                    <div key={key}>
                        <div className="flex items-center">
                            <input
                                id={key}
                                type="checkbox"
                                checked={controls[key as keyof typeof controls].enabled}
                                onChange={(e) => handleNestedChange(key as any, 'enabled', e.target.checked)}
                                className="w-4 h-4 text-blue-600 bg-gray-700 border-gray-600 rounded focus:ring-blue-500"
                            />
                            <label htmlFor={key} className="ml-2 text-sm font-medium text-gray-300 capitalize">{key.replace('Keywords', ' Keywords')}</label>
                        </div>
                        {controls[key as keyof typeof controls].enabled && (
                            <input
                                type="text"
                                value={controls[key as keyof typeof controls].value}
                                onChange={(e) => handleNestedChange(key as any, 'value', e.target.value)}
                                className="mt-2 w-full bg-gray-800 border border-gray-700 text-white text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2"
                                placeholder={`Enter ${key}...`}
                            />
                        )}
                    </div>
                ))}
            </div>

            {/* API Key */}
            <div className="space-y-2 pt-4 border-t border-gray-700">
                <label htmlFor="apiKey" className="block text-sm font-medium text-gray-300">API Secret</label>
                <input
                    id="apiKey"
                    type="password"
                    value={controls.apiKey}
                    onChange={(e) => onControlChange('apiKey', e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 text-white text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2"
                    placeholder="Enter your Google AI Studio key"
                />
            </div>
        </aside>
    );
};

const KeywordTag: React.FC<{ keyword: string; onRemove: () => void }> = ({ keyword, onRemove }) => (
    <span className="flex items-center bg-gray-700 text-sm rounded-full px-3 py-1">
        {keyword}
        <button onClick={onRemove} className="ml-2 text-gray-400 hover:text-white">
            <IconX className="w-3 h-3" />
        </button>
    </span>
);

const FileRow: React.FC<{ 
    mediaFile: MediaFile; 
    onRemove: (id: string) => void;
    onMetadataChange: (id: string, newMetadata: Metadata) => void;
}> = ({ mediaFile, onRemove, onMetadataChange }) => {

    const handleKeywordRemove = (index: number) => {
        if (!mediaFile.metadata) return;
        const newKeywords = [...mediaFile.metadata.keywords];
        newKeywords.splice(index, 1);
        onMetadataChange(mediaFile.id, { ...mediaFile.metadata, keywords: newKeywords });
    };

    const handleInputChange = (field: keyof Metadata, value: string) => {
        if (!mediaFile.metadata) return;
        onMetadataChange(mediaFile.id, { ...mediaFile.metadata, [field]: value });
    };

    const StatusIndicator = ({ status }: { status: GenerationStatus }) => {
        switch (status) {
            case 'generating': return <div className="flex items-center text-blue-400"><IconSpinner className="w-5 h-5 mr-2" /> Generating</div>;
            case 'complete': return <div className="flex items-center text-green-400"><IconCheckCircle className="w-5 h-5 mr-2" /> Complete</div>;
            case 'error': return <div className="flex items-center text-red-400"><IconExclamationCircle className="w-5 h-5 mr-2" /> Error</div>;
            case 'pending':
            default: return <div className="text-gray-400">Pending</div>;
        }
    };
    
    return (
        <div className="bg-gray-800 rounded-lg p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            {/* Left Column: Preview & Info */}
            <div className="md:col-span-3 flex flex-col items-center text-center">
                 {mediaFile.previewUrl ? 
                    <img src={mediaFile.previewUrl} alt={mediaFile.file.name} className="w-32 h-32 object-cover rounded-md bg-gray-700" /> 
                    : <IconFile className="w-32 h-32 text-gray-600"/>
                }
                <p className="text-sm font-medium mt-2 break-all">{mediaFile.file.name}</p>
                <div className="text-xs mt-1">
                    <StatusIndicator status={mediaFile.status} />
                </div>
                 {mediaFile.status === 'error' && <p className="text-xs text-red-400 mt-1 max-w-full break-words">{mediaFile.error}</p>}
                <button onClick={() => onRemove(mediaFile.id)} className="mt-2 text-red-400 hover:text-red-300 text-xs">Remove</button>
            </div>

            {/* Right Column: Metadata */}
            <div className="md:col-span-9 space-y-3">
                <div>
                    <label className="text-sm font-medium text-gray-300">Title</label>
                    <input 
                        type="text" 
                        value={mediaFile.metadata?.title || ''}
                        onChange={e => handleInputChange('title', e.target.value)}
                        className="w-full bg-gray-900 border border-gray-700 text-white rounded-md p-2 mt-1 text-sm focus:ring-blue-500 focus:border-blue-500" 
                        disabled={!mediaFile.metadata}
                    />
                </div>
                <div>
                    <label className="text-sm font-medium text-gray-300">Description</label>
                    <textarea 
                        value={mediaFile.metadata?.description || ''}
                        onChange={e => handleInputChange('description', e.target.value)}
                        rows={3} 
                        className="w-full bg-gray-900 border border-gray-700 text-white rounded-md p-2 mt-1 text-sm focus:ring-blue-500 focus:border-blue-500" 
                        disabled={!mediaFile.metadata}
                    />
                </div>
                <div>
                    <label className="text-sm font-medium text-gray-300">Keywords</label>
                    <div className="mt-1 flex flex-wrap gap-2 p-2 bg-gray-900 rounded-md border border-gray-700 min-h-[42px]">
                        {mediaFile.metadata?.keywords.map((kw, index) => (
                            <KeywordTag key={`${kw}-${index}`} keyword={kw} onRemove={() => handleKeywordRemove(index)} />
                        ))}
                        {!mediaFile.metadata && <span className="text-sm text-gray-500 italic">Keywords will appear here...</span>}
                    </div>
                </div>
            </div>
        </div>
    );
};


// Main App Component
const App: React.FC = () => {
    const [files, setFiles] = useState<MediaFile[]>([]);
    const [isGenerating, setIsGenerating] = useState(false);
    const [controls, setControls] = useState<ControlsState>({
        useProModel: false,
        titleLength: 70,
        descriptionLength: 150,
        keywordsCount: 30,
        vectorInputType: VectorInputType.Illustration,
        prefix: { enabled: false, value: '' },
        suffix: { enabled: false, value: '' },
        negativeKeywords: { enabled: false, value: '' },
        apiKey: '',
    });

    const handleControlChange = useCallback(<K extends keyof ControlsState>(key: K, value: ControlsState[K]) => {
        setControls(prev => ({ ...prev, [key]: value }));
    }, []);

    const handleFilesAdded = (newFiles: File[]) => {
        const preparedFiles: MediaFile[] = newFiles.map(file => ({
            id: `${file.name}-${file.lastModified}-${Math.random()}`,
            file,
            previewUrl: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
            status: 'pending',
            metadata: null
        }));
        setFiles(prev => [...prev, ...preparedFiles]);
    };

    const handleRemoveFile = (id: string) => {
        setFiles(prev => prev.filter(f => f.id !== id));
    };
    
    const handleMetadataChange = (id: string, newMetadata: Metadata) => {
        setFiles(prev => prev.map(f => f.id === id ? { ...f, metadata: newMetadata } : f));
    };

    const handleClearAll = () => {
        setFiles([]);
    };
    
    const handleGenerateAll = async () => {
        setIsGenerating(true);
        const filesToProcess = files.filter(f => f.status === 'pending' || f.status === 'error');

        for (const file of filesToProcess) {
            setFiles(prev => prev.map(f => f.id === file.id ? { ...f, status: 'generating', error: undefined } : f));
            try {
                const metadata = await generateMetadata(file, controls);
                setFiles(prev => prev.map(f => f.id === file.id ? { ...f, status: 'complete', metadata } : f));
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
                setFiles(prev => prev.map(f => f.id === file.id ? { ...f, status: 'error', error: errorMessage } : f));
            }
        }
        setIsGenerating(false);
    };
    
    const handleExportCsv = () => {
        const headers = ['Filename', 'Title', 'Keywords'];
        let csvContent = headers.join(',') + '\n';
        
        files.filter(f => f.status === 'complete' && f.metadata).forEach(f => {
            const { file, metadata } = f;
            if (!metadata) return;

            // Escape commas and quotes in title
            const safeTitle = `"${metadata.title.replace(/"/g, '""')}"`;
            // Join keywords with a comma and enclose in quotes
            const keywordsStr = `"${metadata.keywords.join(',')}"`;

            const row = [file.name, safeTitle, keywordsStr];
            csvContent += row.join(',') + '\n';
        });

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', 'metadata_export.csv');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };


    const canGenerate = useMemo(() => files.some(f => f.status === 'pending' || f.status === 'error'), [files]);
    const canExport = useMemo(() => files.some(f => f.status === 'complete'), [files]);

    return (
        <div className="min-h-screen bg-gray-950 flex flex-col">
            <header className="bg-gray-900 border-b border-gray-700 p-4 text-center">
                <h1 className="text-2xl font-bold text-white">Microstock AI Metadata Generator</h1>
                <p className="text-sm text-gray-400">Powered by Google Gemini</p>
            </header>
            <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
                <ControlsSidebar 
                    controls={controls}
                    onControlChange={handleControlChange}
                    onGenerateAll={handleGenerateAll}
                    onClearAll={handleClearAll}
                    onExportCsv={handleExportCsv}
                    isGenerating={isGenerating}
                    canGenerate={canGenerate}
                    canExport={canExport}
                />
                <main className="flex-1 p-4 md:p-6 overflow-y-auto">
                    <FileUpload onFilesAdded={handleFilesAdded} disabled={isGenerating} />
                    {files.length > 0 ? (
                        <div className="mt-6 space-y-4">
                            {files.map(file => (
                                <FileRow key={file.id} mediaFile={file} onRemove={handleRemoveFile} onMetadataChange={handleMetadataChange} />
                            ))}
                        </div>
                    ) : (
                        <div className="mt-6 text-center text-gray-500">
                            <p>Upload files to get started.</p>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
};

export default App;