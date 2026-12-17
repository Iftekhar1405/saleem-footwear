import { useState } from "react";
import PropTypes from "prop-types";
import { Button, Tooltip, useToast } from "@chakra-ui/react";
import { DownloadIcon } from "@chakra-ui/icons";
import { downloadProductPhotos } from "../../utils/downloadProductPhotos";

/**
 * Downloads the photos of every product matching `params` (the product-list
 * query params) as one ZIP. Shows progress on the button while it runs.
 */
const PhotoZipButton = ({ params, isDisabled = false, label = "Photos (ZIP)" }) => {
  const [progress, setProgress] = useState(null);
  const toast = useToast();

  const handleClick = async () => {
    setProgress({ done: 0, total: 0, stage: "Finding products" });
    try {
      const result = await downloadProductPhotos(params, { onProgress: setProgress });
      toast({
        title: result.images
          ? `Downloaded ${result.images} photo${result.images === 1 ? "" : "s"} from ${result.products} product${result.products === 1 ? "" : "s"}`
          : "No photos to download",
        description: result.failed ? `${result.failed} photo(s) could not be fetched and were skipped.` : undefined,
        status: result.failed ? "warning" : result.images ? "success" : "info",
        duration: 4000,
        isClosable: true,
      });
    } catch (err) {
      toast({
        title: "Photo download failed",
        description: err.response?.status === 401 ? "Please sign in again." : err.message,
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setProgress(null);
    }
  };

  return (
    <Tooltip label="Download the photos of every product matching these filters as a ZIP" hasArrow>
      <Button
        size="sm"
        colorScheme="blue"
        variant="outline"
        leftIcon={<DownloadIcon />}
        onClick={handleClick}
        isLoading={!!progress}
        loadingText={progress?.total ? `${progress.stage} ${progress.done}/${progress.total}` : progress?.stage}
        isDisabled={isDisabled}
      >
        {label}
      </Button>
    </Tooltip>
  );
};

PhotoZipButton.propTypes = {
  params: PropTypes.object.isRequired,
  isDisabled: PropTypes.bool,
  label: PropTypes.string,
};

export default PhotoZipButton;
