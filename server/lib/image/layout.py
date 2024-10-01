from lib.errors import TrackError


def _inline(lines=[], segment=['text', [[0,0],[0,200],[200,200],[200,0]]]):
    """
    Check if the last segment in a 'line' is horizontally alined with the target segment.
    If yes, add it to the line. If not, add a new line made of the target segment.
    Don't assume the line's segments are sorted.

    Note:
        * A segment is a text with its surrounding box: e.g. ['text', [[0,0],[0,200],[200,200],[200,0]]]
        * A line is a list of segments which horizontal middles fall between each other high and low borders

    Args:
        lines (list): The cache that will hold the list of lines
        segment (any): A segment
    """    
    try:
        if len(lines) == 0:
            lines.append([segment])
            return
        box1 = lines[-1][-1][1]
        box2 = segment[1]
        leftmost, rightmost = (box1, box2) if box1[0][0] < box2[0][0] else (box2, box1)

        middle = (leftmost[0][1] + leftmost[1][1]) / 2
        nmiddle = (rightmost[0][1] + rightmost[1][1]) / 2

        if middle > rightmost[0][1] and middle < rightmost[1][1] and nmiddle > leftmost[0][1] and nmiddle < leftmost[1][1]:
            lines[-1].append(segment)
        else:
            lines.append([segment])
    except Exception as e:
        raise TrackError(e)
    
def prepare_lines(segments=[['text', [[0,0],[0,200],[200,200],[200,0]]]]):
    """
    Return a list of lines, where a line is a list of segments that are horizontally alined.
    Each segment in the line are sorted by the topleft hotizontal position.

    Note:
        * A segment is a text with its surrounding box: e.g. ['text', [[0,0],[0,200],[200,200],[200,0]]]
        * A line is a list of segments which horizontal middles fall between each other high and low borders

    Args:
        segments (list): List of segments
    """   
    try:     
        lines = []
        sorted_segments = sorted(segments, key=lambda s: (s[1][0][1] + s[1][1][1]) / 2)
        for segment in sorted_segments:
            _inline(lines, segment)
        cache=[]
        for line in lines:
            cache.append(sorted(line, key=lambda segment:segment[1][0][0]))
        return cache
    except Exception as e:
        raise TrackError(e)
    
def merge_lines(lines=[]):
    """
    Return a list of segments out of a list of lines (line is a list of alined segments, sorted by their topleft hotizontal position).
    If the segments in a given line are closed "enough" to each other (horizontally), they arge merged. 
    Otherwise they are kept separate (the last one being a candidate for merge with the next segment).

    Note:
        * A segment is a text with its surrounding box, prediction confidence, and google coded language: e.g. ['text', [[0,0],[0,200],[200,200],[200,0]], 0.94, 'en']
        * A line is a list of segments which horizontal middles fall between each other high and low borders
        * The line needs to have all segments sorted by growing horizontal position of the topleft corner

    Args:
        lines (list): List of lines where a line is a list of segments that are horizontally alined and each segment are sorted by the topleft hotizontal position.
    """ 
    try:
        merged_lines = []

        for line_segments in lines:
            # Start a new line with the first segment
            merged_lines.append(line_segments[0])

            for i in range(1, len(line_segments)):
                # Get the last segment in merged_lines and the next segment in line_segments
                last_segment = merged_lines[-1]
                current_segment = line_segments[i]

                last_locale = last_segment[-1]
                current_locale = current_segment[-1]
                
                last_conf = last_segment[2]
                current_conf = current_segment[2]
                
                last_box = last_segment[1]
                current_box = current_segment[1]            

                # Check if the segments are close enough horizontally to merge
                if last_locale == current_locale and abs(current_box[0][0] - last_box[2][0]) < 30:
                    # Merge the text and bounding boxes
                    separator = ' '
                    if 'zh' in current_locale:
                        separator = '' # There is no space between words in Chinese
                    merged_text = f'{last_segment[0]}{separator}{current_segment[0]}'
                    merged_conf = (last_conf + current_conf) / 2
                    merged_locale = current_locale
                    merged_box = [
                        (min(last_box[0][0], current_box[0][0]), min(last_box[0][1], current_box[0][1])),
                        (min(last_box[1][0], current_box[1][0]), max(last_box[1][1], current_box[1][1])),
                        (max(last_box[2][0], current_box[2][0]), max(last_box[2][1], current_box[2][1])),
                        (max(last_box[3][0], current_box[3][0]), min(last_box[3][1], current_box[3][1]))
                    ]

                    # Replace the last segment with the merged one
                    merged_lines[-1] = [merged_text, merged_box, merged_conf, merged_locale]
                else:
                    # If not mergeable, just add the current segment as a new line
                    merged_lines.append(current_segment)
        return merged_lines
    except Exception as e:
        raise TrackError(e)
    
def identify_sentences(segments=[['text', [[0,0],[0,200],[200,200],[200,0]]]]):
    """
    Return a list of segments out of a list of segments.
    The segments that are identified as being part of a same 'line' are merged, provided they are close "enough" (horizontally).
    In essence, the new segments are likely to be "sentences".
   
    Note:
        * A segment is a text with its surrounding box, prediction confidence, and google coded language: e.g. ['text', [[0,0],[0,200],[200,200],[200,0]], 0.94, 'en']
        * Two segments are deemed alined if their middle fall between each other high and low horizontal borders
 
    Args:
        segments (list): List of merged segments
    """
    try:
        lines = prepare_lines(segments)
        sentences = merge_lines(lines)
        return sentences
    except Exception as e:
        raise TrackError(e)